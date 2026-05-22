const express = require('express');
const router = express.Router();
const db = require('../models/database');
const { isAuthenticated, hasRole } = require('../middleware/auth');

// ============ ROOMS ============
router.get('/rooms', isAuthenticated, (req, res) => {
  const { status, type, floor } = req.query;
  let sql = `SELECT r.*, rt.name as type_name, rt.base_price FROM rooms r JOIN room_types rt ON r.room_type_id = rt.id WHERE 1=1`;
  const params = [];
  if (status) { sql += ' AND r.status = ?'; params.push(status); }
  if (type) { sql += ' AND r.room_type_id = ?'; params.push(type); }
  if (floor) { sql += ' AND r.floor = ?'; params.push(floor); }
  sql += ' ORDER BY r.room_number';
  const rooms = db.prepare(sql).all(...params);
  const roomTypes = db.prepare('SELECT * FROM room_types').all();
  res.render('admin/hotel/rooms', { title: 'Room Management', rooms, roomTypes, filters: { status, type, floor } });
});

router.post('/rooms/:id/status', isAuthenticated, (req, res) => {
  db.prepare('UPDATE rooms SET status = ? WHERE id = ?').run(req.body.status, req.params.id);
  req.session.success = 'Room status updated';
  res.redirect('/admin/hotel/rooms');
});


// ============ GUESTS ============
router.get('/guests', isAuthenticated, (req, res) => {
  const { search, vip } = req.query;
  let sql = 'SELECT * FROM guests WHERE 1=1';
  const params = [];
  if (search) { sql += ' AND (first_name LIKE ? OR last_name LIKE ? OR email LIKE ?)'; params.push(`%${search}%`,`%${search}%`,`%${search}%`); }
  if (vip) { sql += ' AND vip_level = ?'; params.push(vip); }
  sql += ' ORDER BY created_at DESC';
  const guests = db.prepare(sql).all(...params);
  res.render('admin/hotel/guests', { title: 'Guest Management', guests, filters: { search, vip } });
});

router.get('/guests/new', isAuthenticated, (req, res) => {
  res.render('admin/hotel/guest-form', { title: 'New Guest', guest: null });
});

router.post('/guests/new', isAuthenticated, (req, res) => {
  const { first_name, last_name, email, phone, id_type, id_number, date_of_birth, address, city, country } = req.body;
  try {
    db.prepare('INSERT INTO guests (first_name,last_name,email,phone,id_type,id_number,date_of_birth,address,city,country) VALUES (?,?,?,?,?,?,?,?,?,?)').run(first_name,last_name,email||null,phone||null,id_type||null,id_number||null,date_of_birth||null,address||null,city||null,country||'US');
    req.session.success = 'Guest registered successfully';
    res.redirect('/admin/hotel/guests');
  } catch(e) {
    req.session.error = 'Error: ' + e.message;
    res.redirect('/admin/hotel/guests/new');
  }
});

router.get('/guests/:id', isAuthenticated, (req, res) => {
  const guest = db.prepare('SELECT * FROM guests WHERE id = ?').get(req.params.id);
  if (!guest) { req.session.error = 'Guest not found'; return res.redirect('/admin/hotel/guests'); }
  const bookings = db.prepare(`SELECT b.*, r.room_number, rt.name as room_type FROM bookings b JOIN rooms r ON b.room_id = r.id JOIN room_types rt ON r.room_type_id = rt.id WHERE b.guest_id = ? ORDER BY b.created_at DESC`).all(guest.id);
  const sessions = db.prepare(`SELECT ps.*, cg.name as game_name FROM player_sessions ps LEFT JOIN casino_games cg ON ps.game_id = cg.id WHERE ps.guest_id = ? ORDER BY ps.session_date DESC LIMIT 10`).all(guest.id);
  const loyaltyHistory = db.prepare('SELECT * FROM loyalty_transactions WHERE guest_id = ? ORDER BY created_at DESC LIMIT 20').all(guest.id);
  res.render('admin/hotel/guest-detail', { title: `${guest.first_name} ${guest.last_name}`, guest, bookings, sessions, loyaltyHistory });
});

router.post('/guests/:id', isAuthenticated, (req, res) => {
  const { first_name, last_name, email, phone, id_type, id_number, date_of_birth, address, city, country, vip_level } = req.body;
  db.prepare('UPDATE guests SET first_name=?,last_name=?,email=?,phone=?,id_type=?,id_number=?,date_of_birth=?,address=?,city=?,country=?,vip_level=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').run(first_name,last_name,email||null,phone||null,id_type||null,id_number||null,date_of_birth||null,address||null,city||null,country||'US',vip_level||'standard',req.params.id);
  req.session.success = 'Guest updated';
  res.redirect('/admin/hotel/guests/' + req.params.id);
});


// ============ BOOKINGS ============
router.get('/bookings', isAuthenticated, (req, res) => {
  const { status, date } = req.query;
  let sql = `SELECT b.*, g.first_name, g.last_name, r.room_number, rt.name as room_type
    FROM bookings b JOIN guests g ON b.guest_id = g.id JOIN rooms r ON b.room_id = r.id JOIN room_types rt ON r.room_type_id = rt.id WHERE 1=1`;
  const params = [];
  if (status) { sql += ' AND b.status = ?'; params.push(status); }
  if (date) { sql += ' AND b.check_in <= ? AND b.check_out >= ?'; params.push(date, date); }
  sql += ' ORDER BY b.created_at DESC';
  const bookings = db.prepare(sql).all(...params);
  res.render('admin/hotel/bookings', { title: 'Bookings', bookings, filters: { status, date } });
});

router.get('/bookings/new', isAuthenticated, (req, res) => {
  const guests = db.prepare('SELECT id, first_name, last_name, email FROM guests ORDER BY last_name').all();
  const rooms = db.prepare(`SELECT r.*, rt.name as type_name, rt.base_price FROM rooms r JOIN room_types rt ON r.room_type_id = rt.id WHERE r.status = 'available' ORDER BY r.room_number`).all();
  res.render('admin/hotel/booking-form', { title: 'New Booking', booking: null, guests, rooms });
});

router.post('/bookings/new', isAuthenticated, (req, res) => {
  const { guest_id, room_id, check_in, check_out, adults, children, total_amount, payment_method, special_requests } = req.body;
  const ref = 'BK' + Date.now().toString(36).toUpperCase();
  try {
    db.prepare('INSERT INTO bookings (booking_ref,guest_id,room_id,check_in,check_out,adults,children,total_amount,payment_method,special_requests,booked_by) VALUES (?,?,?,?,?,?,?,?,?,?,?)').run(ref,guest_id,room_id,check_in,check_out,adults||1,children||0,total_amount,payment_method||null,special_requests||null,req.session.user.id);
    db.prepare("UPDATE rooms SET status='reserved' WHERE id=?").run(room_id);
    req.session.success = `Booking ${ref} created successfully`;
    res.redirect('/admin/hotel/bookings');
  } catch(e) {
    req.session.error = 'Error: ' + e.message;
    res.redirect('/admin/hotel/bookings/new');
  }
});

router.post('/bookings/:id/checkin', isAuthenticated, (req, res) => {
  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id);
  if (booking) {
    db.prepare("UPDATE bookings SET status='checked_in', updated_at=CURRENT_TIMESTAMP WHERE id=?").run(req.params.id);
    db.prepare("UPDATE rooms SET status='occupied' WHERE id=?").run(booking.room_id);
    db.prepare("INSERT INTO revenue_log (source,amount,description,reference_type,reference_id) VALUES ('hotel',?,?,?,?)").run(booking.total_amount, `Check-in: ${booking.booking_ref}`, 'booking', booking.id);
    req.session.success = 'Guest checked in successfully';
  }
  res.redirect('/admin/hotel/bookings');
});

router.post('/bookings/:id/checkout', isAuthenticated, (req, res) => {
  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id);
  if (booking) {
    db.prepare("UPDATE bookings SET status='checked_out', updated_at=CURRENT_TIMESTAMP WHERE id=?").run(req.params.id);
    db.prepare("UPDATE rooms SET status='cleaning' WHERE id=?").run(booking.room_id);
    // Award loyalty points (1 point per $1 spent)
    const points = Math.floor(booking.total_amount);
    db.prepare('UPDATE guests SET loyalty_points = loyalty_points + ?, total_spent = total_spent + ? WHERE id = ?').run(points, booking.total_amount, booking.guest_id);
    db.prepare("INSERT INTO loyalty_transactions (guest_id,points,type,source,description) VALUES (?,?,'earn','hotel',?)").run(booking.guest_id, points, `Hotel stay: ${booking.booking_ref}`);
    req.session.success = 'Guest checked out. ' + points + ' loyalty points awarded.';
  }
  res.redirect('/admin/hotel/bookings');
});

router.post('/bookings/:id/cancel', isAuthenticated, (req, res) => {
  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id);
  if (booking) {
    db.prepare("UPDATE bookings SET status='cancelled', updated_at=CURRENT_TIMESTAMP WHERE id=?").run(req.params.id);
    db.prepare("UPDATE rooms SET status='available' WHERE id=?").run(booking.room_id);
  }
  req.session.success = 'Booking cancelled';
  res.redirect('/admin/hotel/bookings');
});

module.exports = router;
