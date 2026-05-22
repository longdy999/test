const express = require('express');
const session = require('express-session');
const path = require('path');
const { setLocals } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 3000;

// View engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Session configuration
app.use(session({
  secret: process.env.SESSION_SECRET || 'grand-royal-casino-hotel-secret-2026',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 8 * 60 * 60 * 1000 } // 8 hours
}));

// Global template variables
app.use(setLocals);

// Routes
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const hotelRoutes = require('./routes/hotel');
const casinoRoutes = require('./routes/casino');
const loyaltyRoutes = require('./routes/loyalty');
const eventsRoutes = require('./routes/events');
const restaurantRoutes = require('./routes/restaurant');
const publicRoutes = require('./routes/public');

app.use('/admin', authRoutes);
app.use('/admin', adminRoutes);
app.use('/admin/hotel', hotelRoutes);
app.use('/admin/casino', casinoRoutes);
app.use('/admin/loyalty', loyaltyRoutes);
app.use('/admin/events', eventsRoutes);
app.use('/admin/restaurants', restaurantRoutes);
app.use('/', publicRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).render('public/404', { title: 'Page Not Found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).render('admin/error', {
    title: 'Error',
    message: process.env.NODE_ENV === 'production' ? 'Something went wrong' : err.message,
    user: req.session ? req.session.user : null
  });
});

app.listen(PORT, () => {
  console.log(`\n  Grand Royal Casino & Hotel CMS`);
  console.log(`  ================================`);
  console.log(`  Server:  http://localhost:${PORT}`);
  console.log(`  Admin:   http://localhost:${PORT}/admin`);
  console.log(`  Login:   admin / admin123\n`);
});
