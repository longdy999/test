const express = require('express');
const router = express.Router();
const db = require('../models/database');
const { isAuthenticated, hasRole } = require('../middleware/auth');

// ============ OVERVIEW ============
router.get('/', isAuthenticated, (req, res) => {
  const games = db.prepare('SELECT * FROM casino_games ORDER BY type, name').all();
  const tables = db.prepare(`SELECT ct.*, cg.name as game_name FROM casino_tables ct JOIN casino_games cg ON ct.game_id = cg.id ORDER BY ct.table_number`).all();
  const slots = db.prepare('SELECT * FROM slot_machines ORDER BY machine_number').all();
  const stats = {
    openTables: db.prepare("SELECT COUNT(*) as c FROM casino_tables WHERE status='open'").get().c,
    activeSlots: db.prepare("SELECT COUNT(*) as c FROM slot_machines WHERE status='active'").get().c,
    todaySessions: db.prepare("SELECT COUNT(*) as c FROM player_sessions WHERE date(session_date)=date('now')").get().c,
    todayRevenue: db.prepare("SELECT COALESCE(SUM(buy_in - cash_out),0) as t FROM player_sessions WHERE date(session_date)=date('now')").get().t
  };
  res.render('admin/casino/overview', { title: 'Casino Floor', games, tables, slots, stats });
});

// ============ TABLES ============
router.get('/tables', isAuthenticated, (req, res) => {
  const tables = db.prepare(`SELECT ct.*, cg.name as game_name, cg.type as game_type FROM casino_tables ct JOIN casino_games cg ON ct.game_id = cg.id ORDER BY ct.table_number`).all();
  const games = db.prepare("SELECT * FROM casino_games WHERE type IN ('table','poker') ORDER BY name").all();
  res.render('admin/casino/tables', { title: 'Table Games', tables, games });
});

router.post('/tables/:id/status', isAuthenticated, (req, res) => {
  db.prepare('UPDATE casino_tables SET status=?, dealer_name=? WHERE id=?').run(req.body.status, req.body.dealer_name || '', req.params.id);
  req.session.success = 'Table updated';
  res.redirect('/admin/casino/tables');
});

router.post('/tables/new', isAuthenticated, hasRole('admin','manager','casino_floor'), (req, res) => {
  const { table_number, game_id, min_bet, max_bet, seats, floor_section } = req.body;
  try {
    db.prepare('INSERT INTO casino_tables (table_number,game_id,min_bet,max_bet,seats,floor_section) VALUES (?,?,?,?,?,?)').run(table_number, game_id, min_bet, max_bet, seats||7, floor_section||'Main Floor');
    req.session.success = 'Table added';
  } catch(e) { req.session.error = e.message; }
  res.redirect('/admin/casino/tables');
});


// ============ SLOTS ============
router.get('/slots', isAuthenticated, (req, res) => {
  const slots = db.prepare('SELECT * FROM slot_machines ORDER BY machine_number').all();
  res.render('admin/casino/slots', { title: 'Slot Machines', slots });
});

router.post('/slots/:id/status', isAuthenticated, (req, res) => {
  db.prepare('UPDATE slot_machines SET status=? WHERE id=?').run(req.body.status, req.params.id);
  req.session.success = 'Slot machine updated';
  res.redirect('/admin/casino/slots');
});

router.post('/slots/new', isAuthenticated, hasRole('admin','manager','casino_floor'), (req, res) => {
  const { machine_number, name, type, denomination, max_bet, jackpot_amount, payout_percentage, floor_section } = req.body;
  try {
    db.prepare('INSERT INTO slot_machines (machine_number,name,type,denomination,max_bet,jackpot_amount,payout_percentage,floor_section) VALUES (?,?,?,?,?,?,?,?)').run(machine_number,name,type,denomination,max_bet||0,jackpot_amount||0,payout_percentage||92.5,floor_section||'Slot Floor');
    req.session.success = 'Slot machine added';
  } catch(e) { req.session.error = e.message; }
  res.redirect('/admin/casino/slots');
});

// ============ PLAYER TRACKING ============
router.get('/players', isAuthenticated, (req, res) => {
  const sessions = db.prepare(`
    SELECT ps.*, g.first_name, g.last_name, g.vip_level, cg.name as game_name
    FROM player_sessions ps
    JOIN guests g ON ps.guest_id = g.id
    LEFT JOIN casino_games cg ON ps.game_id = cg.id
    ORDER BY ps.session_date DESC LIMIT 50
  `).all();
  const topPlayers = db.prepare(`
    SELECT g.*, SUM(ps.buy_in) as total_buy_in, SUM(ps.cash_out) as total_cash_out, COUNT(ps.id) as session_count
    FROM guests g JOIN player_sessions ps ON g.id = ps.guest_id
    GROUP BY g.id ORDER BY total_buy_in DESC LIMIT 10
  `).all();
  res.render('admin/casino/players', { title: 'Player Tracking', sessions, topPlayers });
});

router.get('/players/new-session', isAuthenticated, (req, res) => {
  const guests = db.prepare('SELECT id, first_name, last_name, vip_level FROM guests ORDER BY last_name').all();
  const games = db.prepare('SELECT * FROM casino_games WHERE status = ? ORDER BY name').all('active');
  const tables = db.prepare("SELECT * FROM casino_tables WHERE status='open'").all();
  const slots = db.prepare("SELECT * FROM slot_machines WHERE status='active'").all();
  res.render('admin/casino/session-form', { title: 'New Player Session', guests, games, tables, slots });
});

router.post('/players/new-session', isAuthenticated, (req, res) => {
  const { guest_id, game_type, game_id, table_id, slot_id, buy_in, cash_out, duration_minutes, notes } = req.body;
  db.prepare('INSERT INTO player_sessions (guest_id,game_type,game_id,table_id,slot_id,buy_in,cash_out,duration_minutes,notes) VALUES (?,?,?,?,?,?,?,?,?)').run(guest_id,game_type,game_id||null,table_id||null,slot_id||null,buy_in||0,cash_out||0,duration_minutes||0,notes||null);
  // Award loyalty points for casino play (1 point per $5 wagered)
  const points = Math.floor((buy_in || 0) / 5);
  if (points > 0) {
    db.prepare('UPDATE guests SET loyalty_points = loyalty_points + ? WHERE id = ?').run(points, guest_id);
    db.prepare("INSERT INTO loyalty_transactions (guest_id,points,type,source,description) VALUES (?,?,'earn','casino','Casino play bonus')").run(guest_id, points);
  }
  // Log revenue
  const revenue = (buy_in || 0) - (cash_out || 0);
  if (revenue > 0) {
    db.prepare("INSERT INTO revenue_log (source,amount,description,reference_type,reference_id) VALUES ('casino',?,'Player session','player_session',last_insert_rowid())").run(revenue);
  }
  req.session.success = 'Player session recorded';
  res.redirect('/admin/casino/players');
});

module.exports = router;
