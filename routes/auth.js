const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../models/database');

// Login page
router.get('/login', (req, res) => {
  if (req.session.user) {
    return res.redirect('/admin');
  }
  res.render('admin/login', { title: 'Login', error: null });
});

// Login handler
router.post('/login', (req, res) => {
  const { username, password } = req.body;

  const user = db.prepare('SELECT * FROM users WHERE username = ? OR email = ?').get(username, username);

  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.render('admin/login', { 
      title: 'Login', 
      error: 'Invalid username or password' 
    });
  }

  req.session.user = {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role
  };

  res.redirect('/admin');
});

// Register page
router.get('/register', (req, res) => {
  if (req.session.user) {
    return res.redirect('/admin');
  }
  res.render('admin/register', { title: 'Register', error: null });
});

// Register handler
router.post('/register', (req, res) => {
  const { username, email, password, confirmPassword } = req.body;

  if (password !== confirmPassword) {
    return res.render('admin/register', { 
      title: 'Register', 
      error: 'Passwords do not match' 
    });
  }

  if (password.length < 6) {
    return res.render('admin/register', { 
      title: 'Register', 
      error: 'Password must be at least 6 characters' 
    });
  }

  const existing = db.prepare('SELECT id FROM users WHERE username = ? OR email = ?').get(username, email);
  if (existing) {
    return res.render('admin/register', { 
      title: 'Register', 
      error: 'Username or email already exists' 
    });
  }

  const hashedPassword = bcrypt.hashSync(password, 10);
  db.prepare('INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)').run(
    username, email, hashedPassword, 'editor'
  );

  req.session.success = 'Registration successful! Please login.';
  res.redirect('/admin/login');
});

// Logout
router.get('/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/admin/login');
});

module.exports = router;
