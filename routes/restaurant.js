const express = require('express');
const router = express.Router();
const db = require('../models/database');
const { isAuthenticated, hasRole } = require('../middleware/auth');

router.get('/', isAuthenticated, (req, res) => {
  const restaurants = db.prepare('SELECT * FROM restaurants ORDER BY name').all();
  const todayReservations = db.prepare(`
    SELECT rr.*, r.name as restaurant_name, g.first_name, g.last_name
    FROM restaurant_reservations rr
    JOIN restaurants r ON rr.restaurant_id = r.id
    LEFT JOIN guests g ON rr.guest_id = g.id
    WHERE rr.reservation_date = date('now')
    ORDER BY rr.reservation_time
  `).all();
  res.render('admin/restaurants/overview', { title: 'Restaurants & Dining', restaurants, todayReservations });
});

router.get('/:id/menu', isAuthenticated, (req, res) => {
  const restaurant = db.prepare('SELECT * FROM restaurants WHERE id = ?').get(req.params.id);
  if (!restaurant) { req.session.error = 'Restaurant not found'; return res.redirect('/admin/restaurants'); }
  const menuItems = db.prepare('SELECT * FROM menu_items WHERE restaurant_id = ? ORDER BY category, name').all(req.params.id);
  res.render('admin/restaurants/menu', { title: restaurant.name + ' Menu', restaurant, menuItems });
});

router.post('/:id/menu/new', isAuthenticated, (req, res) => {
  const { name, description, category, price, dietary_info, is_featured } = req.body;
  db.prepare('INSERT INTO menu_items (restaurant_id,name,description,category,price,dietary_info,is_featured) VALUES (?,?,?,?,?,?,?)').run(req.params.id,name,description||null,category,price,dietary_info||null,is_featured?1:0);
  req.session.success = 'Menu item added';
  res.redirect('/admin/restaurants/' + req.params.id + '/menu');
});

router.post('/menu/:id/toggle', isAuthenticated, (req, res) => {
  const item = db.prepare('SELECT * FROM menu_items WHERE id = ?').get(req.params.id);
  db.prepare('UPDATE menu_items SET is_available = NOT is_available WHERE id = ?').run(req.params.id);
  req.session.success = 'Item availability toggled';
  res.redirect('/admin/restaurants/' + item.restaurant_id + '/menu');
});

router.post('/menu/:id/delete', isAuthenticated, (req, res) => {
  const item = db.prepare('SELECT * FROM menu_items WHERE id = ?').get(req.params.id);
  db.prepare('DELETE FROM menu_items WHERE id = ?').run(req.params.id);
  req.session.success = 'Menu item deleted';
  res.redirect('/admin/restaurants/' + item.restaurant_id + '/menu');
});


// ============ RESERVATIONS ============
router.get('/reservations', isAuthenticated, (req, res) => {
  const { date, status, restaurant_id } = req.query;
  let sql = `SELECT rr.*, r.name as restaurant_name, g.first_name as g_first, g.last_name as g_last
    FROM restaurant_reservations rr
    JOIN restaurants r ON rr.restaurant_id = r.id
    LEFT JOIN guests g ON rr.guest_id = g.id WHERE 1=1`;
  const params = [];
  if (date) { sql += ' AND rr.reservation_date = ?'; params.push(date); }
  if (status) { sql += ' AND rr.status = ?'; params.push(status); }
  if (restaurant_id) { sql += ' AND rr.restaurant_id = ?'; params.push(restaurant_id); }
  sql += ' ORDER BY rr.reservation_date DESC, rr.reservation_time';
  const reservations = db.prepare(sql).all(...params);
  const restaurants = db.prepare('SELECT * FROM restaurants ORDER BY name').all();
  res.render('admin/restaurants/reservations', { title: 'Reservations', reservations, restaurants, filters: { date, status, restaurant_id } });
});

router.post('/reservations/new', isAuthenticated, (req, res) => {
  const { restaurant_id, guest_id, guest_name, guest_phone, party_size, reservation_date, reservation_time, special_requests } = req.body;
  db.prepare('INSERT INTO restaurant_reservations (restaurant_id,guest_id,guest_name,guest_phone,party_size,reservation_date,reservation_time,special_requests) VALUES (?,?,?,?,?,?,?,?)').run(restaurant_id,guest_id||null,guest_name,guest_phone||null,party_size,reservation_date,reservation_time,special_requests||null);
  req.session.success = 'Reservation created';
  res.redirect('/admin/restaurants/reservations');
});

router.post('/reservations/:id/status', isAuthenticated, (req, res) => {
  db.prepare('UPDATE restaurant_reservations SET status = ? WHERE id = ?').run(req.body.status, req.params.id);
  if (req.body.status === 'completed') {
    const resv = db.prepare('SELECT * FROM restaurant_reservations WHERE id = ?').get(req.params.id);
    if (resv && resv.guest_id) {
      db.prepare('UPDATE guests SET loyalty_points = loyalty_points + 50 WHERE id = ?').run(resv.guest_id);
      db.prepare("INSERT INTO loyalty_transactions (guest_id,points,type,source,description) VALUES (?,50,'earn','restaurant','Dining visit')").run(resv.guest_id);
    }
  }
  req.session.success = 'Reservation updated';
  res.redirect('/admin/restaurants/reservations');
});

module.exports = router;
