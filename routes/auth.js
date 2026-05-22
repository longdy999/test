const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../models/database');

router.get('/login', (req, res) => {
  if (req.session.user) return res.redirect('/admin');
  res.render('admin/login', { title: 'Staff Login', error: null });
});

router.post('/login', (req, res) => {
  const { username, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE (username = ? OR email = ?) AND is_active = 1').get(username, username);
  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.render('admin/login', { title: 'Staff Login', error: 'Invalid credentials' });
  }
  req.session.user = { id: user.id, username: user.username, email: user.email, first_name: user.first_name, last_name: user.last_name, role: user.role, avatar: user.avatar };
  res.redirect('/admin');
});

router.get('/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/admin/login');
});

module.exports = router;
