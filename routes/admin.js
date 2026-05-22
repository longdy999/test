const express = require('express');
const router = express.Router();
const db = require('../models/database');
const { isAuthenticated } = require('../middleware/auth');

router.get('/', isAuthenticated, (req, res) => {
  const stats = {
    totalRooms: db.prepare('SELECT COUNT(*) as c FROM rooms').get().c,
    occupiedRooms: db.prepare("SELECT COUNT(*) as c FROM rooms WHERE status='occupied'").get().c,
    availableRooms: db.prepare("SELECT COUNT(*) as c FROM rooms WHERE status='available'").get().c,
    totalGuests: db.prepare('SELECT COUNT(*) as c FROM guests').get().c,
    activeBookings: db.prepare("SELECT COUNT(*) as c FROM bookings WHERE status IN ('confirmed','checked_in')").get().c,
    totalRevenue: db.prepare('SELECT COALESCE(SUM(amount),0) as t FROM revenue_log').get().t,
    todayRevenue: db.prepare("SELECT COALESCE(SUM(amount),0) as t FROM revenue_log WHERE logged_date = date('now')").get().t,
    casinoTables: db.prepare("SELECT COUNT(*) as c FROM casino_tables WHERE status='open'").get().c,
    activeSlots: db.prepare("SELECT COUNT(*) as c FROM slot_machines WHERE status='active'").get().c,
    upcomingEvents: db.prepare("SELECT COUNT(*) as c FROM events WHERE status='upcoming'").get().c,
    loyaltyMembers: db.prepare("SELECT COUNT(*) as c FROM guests WHERE loyalty_points > 0").get().c,
    pendingReservations: db.prepare("SELECT COUNT(*) as c FROM restaurant_reservations WHERE status='pending'").get().c
  };

  const recentBookings = db.prepare(`
    SELECT b.*, g.first_name, g.last_name, r.room_number, rt.name as room_type
    FROM bookings b
    JOIN guests g ON b.guest_id = g.id
    JOIN rooms r ON b.room_id = r.id
    JOIN room_types rt ON r.room_type_id = rt.id
    ORDER BY b.created_at DESC LIMIT 5
  `).all();

  const recentSessions = db.prepare(`
    SELECT ps.*, g.first_name, g.last_name, cg.name as game_name
    FROM player_sessions ps
    JOIN guests g ON ps.guest_id = g.id
    LEFT JOIN casino_games cg ON ps.game_id = cg.id
    ORDER BY ps.session_date DESC LIMIT 5
  `).all();

  res.render('admin/dashboard', { title: 'Dashboard', stats, recentBookings, recentSessions });
});

module.exports = router;
