const express = require('express');
const router = express.Router();
const db = require('../models/database');
const { isAuthenticated, hasRole } = require('../middleware/auth');

// Overview
router.get('/', isAuthenticated, (req, res) => {
  const tiers = db.prepare('SELECT * FROM loyalty_tiers ORDER BY min_points').all();
  const tierStats = tiers.map(t => {
    const nextTier = tiers.find(nt => nt.min_points > t.min_points);
    const maxPts = nextTier ? nextTier.min_points - 1 : 999999999;
    const count = db.prepare('SELECT COUNT(*) as c FROM guests WHERE loyalty_points >= ? AND loyalty_points <= ?').get(t.min_points, maxPts).c;
    return { ...t, member_count: count };
  });
  const recentTransactions = db.prepare(`
    SELECT lt.*, g.first_name, g.last_name FROM loyalty_transactions lt
    JOIN guests g ON lt.guest_id = g.id ORDER BY lt.created_at DESC LIMIT 20
  `).all();
  const promotions = db.prepare('SELECT * FROM promotions ORDER BY start_date DESC').all();
  res.render('admin/loyalty/overview', { title: 'Loyalty Program', tiers: tierStats, recentTransactions, promotions });
});

// Adjust points manually
router.post('/adjust', isAuthenticated, hasRole('admin','manager'), (req, res) => {
  const { guest_id, points, type, description } = req.body;
  const pts = parseInt(points);
  if (type === 'earn' || type === 'bonus') {
    db.prepare('UPDATE guests SET loyalty_points = loyalty_points + ? WHERE id = ?').run(pts, guest_id);
  } else if (type === 'redeem') {
    db.prepare('UPDATE guests SET loyalty_points = loyalty_points - ? WHERE id = ?').run(pts, guest_id);
  }
  db.prepare('INSERT INTO loyalty_transactions (guest_id,points,type,source,description) VALUES (?,?,?,?,?)').run(guest_id, pts, type, 'manual', description || 'Manual adjustment');
  req.session.success = `${pts} points ${type === 'redeem' ? 'redeemed' : 'added'}`;
  res.redirect('/admin/loyalty');
});

// Promotions
router.post('/promotions/new', isAuthenticated, hasRole('admin','manager'), (req, res) => {
  const { title, description, type, value, code, start_date, end_date, min_tier, max_uses } = req.body;
  try {
    db.prepare('INSERT INTO promotions (title,description,type,value,code,start_date,end_date,min_tier,max_uses) VALUES (?,?,?,?,?,?,?,?,?)').run(title,description||null,type,value||0,code||null,start_date,end_date,min_tier||'standard',max_uses||null);
    req.session.success = 'Promotion created';
  } catch(e) { req.session.error = e.message; }
  res.redirect('/admin/loyalty');
});

router.post('/promotions/:id/toggle', isAuthenticated, (req, res) => {
  db.prepare('UPDATE promotions SET is_active = NOT is_active WHERE id = ?').run(req.params.id);
  req.session.success = 'Promotion updated';
  res.redirect('/admin/loyalty');
});

module.exports = router;
