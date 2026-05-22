const express = require('express');
const router = express.Router();
const db = require('../models/database');

router.get('/', (req, res) => {
  const featuredEvents = db.prepare(`SELECT e.*, v.name as venue_name FROM events e LEFT JOIN venues v ON e.venue_id = v.id WHERE e.status='upcoming' AND e.is_featured=1 ORDER BY e.event_date LIMIT 3`).all();
  const roomTypes = db.prepare('SELECT * FROM room_types ORDER BY base_price').all();
  const restaurants = db.prepare('SELECT * FROM restaurants WHERE is_active = 1 ORDER BY name').all();
  res.render('public/home', { title: 'Grand Royal Casino & Hotel', featuredEvents, roomTypes, restaurants });
});

router.get('/rooms', (req, res) => {
  const roomTypes = db.prepare('SELECT * FROM room_types ORDER BY base_price').all();
  res.render('public/rooms', { title: 'Rooms & Suites', roomTypes });
});

router.get('/casino', (req, res) => {
  const games = db.prepare("SELECT * FROM casino_games WHERE status='active' ORDER BY type, name").all();
  res.render('public/casino', { title: 'Casino', games });
});

router.get('/events', (req, res) => {
  const events = db.prepare(`SELECT e.*, v.name as venue_name FROM events e LEFT JOIN venues v ON e.venue_id = v.id WHERE e.status IN ('upcoming','ongoing') ORDER BY e.event_date`).all();
  res.render('public/events', { title: 'Events & Entertainment', events });
});

router.get('/dining', (req, res) => {
  const restaurants = db.prepare('SELECT * FROM restaurants WHERE is_active = 1 ORDER BY name').all();
  res.render('public/dining', { title: 'Dining', restaurants });
});

router.get('/dining/:slug', (req, res) => {
  const restaurant = db.prepare('SELECT * FROM restaurants WHERE slug = ? AND is_active = 1').get(req.params.slug);
  if (!restaurant) return res.status(404).render('public/404', { title: 'Not Found' });
  const menu = db.prepare('SELECT * FROM menu_items WHERE restaurant_id = ? AND is_available = 1 ORDER BY category, name').all(restaurant.id);
  res.render('public/restaurant-detail', { title: restaurant.name, restaurant, menu });
});

router.get('/loyalty', (req, res) => {
  const tiers = db.prepare('SELECT * FROM loyalty_tiers ORDER BY min_points').all();
  res.render('public/loyalty', { title: 'Rewards Program', tiers });
});

router.get('/services', (req, res) => {
  const services = db.prepare('SELECT * FROM services WHERE is_active = 1 ORDER BY category, name').all();
  res.render('public/services', { title: 'Services & Amenities', services });
});

module.exports = router;
