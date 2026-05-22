const express = require('express');
const router = express.Router();
const db = require('../models/database');

// Home page - list published posts
router.get('/', (req, res) => {
  const posts = db.prepare(`
    SELECT posts.*, users.username as author, categories.name as category_name 
    FROM posts 
    LEFT JOIN users ON posts.author_id = users.id 
    LEFT JOIN categories ON posts.category_id = categories.id
    WHERE posts.status = 'published'
    ORDER BY posts.created_at DESC
    LIMIT 10
  `).all();

  const categories = db.prepare('SELECT * FROM categories ORDER BY name').all();

  res.render('public/home', { title: 'Home', posts, categories });
});

// Single post page
router.get('/post/:slug', (req, res) => {
  const post = db.prepare(`
    SELECT posts.*, users.username as author, categories.name as category_name 
    FROM posts 
    LEFT JOIN users ON posts.author_id = users.id 
    LEFT JOIN categories ON posts.category_id = categories.id
    WHERE posts.slug = ? AND posts.status = 'published'
  `).get(req.params.slug);

  if (!post) {
    return res.status(404).render('public/404', { title: 'Not Found' });
  }

  res.render('public/post', { title: post.title, post });
});

// Category page
router.get('/category/:slug', (req, res) => {
  const category = db.prepare('SELECT * FROM categories WHERE slug = ?').get(req.params.slug);
  
  if (!category) {
    return res.status(404).render('public/404', { title: 'Not Found' });
  }

  const posts = db.prepare(`
    SELECT posts.*, users.username as author 
    FROM posts 
    LEFT JOIN users ON posts.author_id = users.id 
    WHERE posts.category_id = ? AND posts.status = 'published'
    ORDER BY posts.created_at DESC
  `).all(category.id);

  res.render('public/category', { title: category.name, category, posts });
});

module.exports = router;
