const express = require('express');
const router = express.Router();
const db = require('../models/database');
const { isAuthenticated, hasRole } = require('../middleware/auth');
const slugify = require('slugify');

router.get('/', isAuthenticated, (req, res) => {
  const events = db.prepare(`SELECT e.*, v.name as venue_name FROM events e LEFT JOIN venues v ON e.venue_id = v.id ORDER BY e.event_date DESC`).all();
  const venues = db.prepare('SELECT * FROM venues ORDER BY name').all();
  res.render('admin/events/list', { title: 'Events & Entertainment', events, venues });
});

router.get('/new', isAuthenticated, (req, res) => {
  const venues = db.prepare('SELECT * FROM venues ORDER BY name').all();
  res.render('admin/events/form', { title: 'New Event', event: null, venues });
});

router.post('/new', isAuthenticated, (req, res) => {
  const { title, description, type, venue_id, event_date, start_time, end_time, ticket_price, vip_price, capacity, performer, is_featured } = req.body;
  const slug = slugify(title, { lower: true, strict: true }) + '-' + Date.now().toString(36);
  try {
    db.prepare('INSERT INTO events (title,slug,description,type,venue_id,event_date,start_time,end_time,ticket_price,vip_price,capacity,performer,is_featured) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)').run(title,slug,description||null,type,venue_id||null,event_date,start_time,end_time||null,ticket_price||0,vip_price||null,capacity||null,performer||null,is_featured?1:0);
    req.session.success = 'Event created';
  } catch(e) { req.session.error = e.message; }
  res.redirect('/admin/events');
});

router.get('/edit/:id', isAuthenticated, (req, res) => {
  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id);
  if (!event) { req.session.error = 'Event not found'; return res.redirect('/admin/events'); }
  const venues = db.prepare('SELECT * FROM venues ORDER BY name').all();
  res.render('admin/events/form', { title: 'Edit Event', event, venues });
});

router.post('/edit/:id', isAuthenticated, (req, res) => {
  const { title, description, type, venue_id, event_date, start_time, end_time, ticket_price, vip_price, capacity, performer, status, is_featured } = req.body;
  db.prepare('UPDATE events SET title=?,description=?,type=?,venue_id=?,event_date=?,start_time=?,end_time=?,ticket_price=?,vip_price=?,capacity=?,performer=?,status=?,is_featured=? WHERE id=?').run(title,description||null,type,venue_id||null,event_date,start_time,end_time||null,ticket_price||0,vip_price||null,capacity||null,performer||null,status||'upcoming',is_featured?1:0,req.params.id);
  req.session.success = 'Event updated';
  res.redirect('/admin/events');
});

router.post('/delete/:id', isAuthenticated, hasRole('admin','manager'), (req, res) => {
  db.prepare('DELETE FROM events WHERE id = ?').run(req.params.id);
  req.session.success = 'Event deleted';
  res.redirect('/admin/events');
});

// Event bookings
router.get('/:id/bookings', isAuthenticated, (req, res) => {
  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id);
  const bookings = db.prepare(`SELECT eb.*, g.first_name, g.last_name, g.email FROM event_bookings eb JOIN guests g ON eb.guest_id = g.id WHERE eb.event_id = ? ORDER BY eb.created_at DESC`).all(req.params.id);
  res.render('admin/events/bookings', { title: 'Event Bookings', event, bookings });
});

router.post('/:id/bookings/new', isAuthenticated, (req, res) => {
  const { guest_id, ticket_type, quantity, total_price } = req.body;
  db.prepare('INSERT INTO event_bookings (event_id,guest_id,ticket_type,quantity,total_price) VALUES (?,?,?,?,?)').run(req.params.id,guest_id,ticket_type||'standard',quantity||1,total_price);
  db.prepare('UPDATE events SET tickets_sold = tickets_sold + ? WHERE id = ?').run(quantity||1, req.params.id);
  db.prepare("INSERT INTO revenue_log (source,amount,description,reference_type,reference_id) VALUES ('event',?,?,?,?)").run(total_price, 'Event ticket', 'event', req.params.id);
  req.session.success = 'Ticket booked';
  res.redirect('/admin/events/' + req.params.id + '/bookings');
});

module.exports = router;
