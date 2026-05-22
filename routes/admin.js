const express = require('express');
const router = express.Router();
const db = require('../models/database');
const { isAuthenticated, isAdmin } = require('../middleware/auth');
const slugify = require('slugify');
const multer = require('multer');
const path = require('path');

// Multer config for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '..', 'public', 'uploads'));
  },
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname);
    cb(null, uniqueName);
  }
});
const upload = multer({ 
  storage,
  fileFilter: (req, file, cb) => {
    const allowed = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  },
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB
});

// Dashboard
router.get('/', isAuthenticated, (req, res) => {
  const postCount = db.prepare('SELECT COUNT(*) as count FROM posts').get().count;
  const publishedCount = db.prepare("SELECT COUNT(*) as count FROM posts WHERE status = 'published'").get().count;
  const draftCount = db.prepare("SELECT COUNT(*) as count FROM posts WHERE status = 'draft'").get().count;
  const categoryCount = db.prepare('SELECT COUNT(*) as count FROM categories').get().count;
  const recentPosts = db.prepare(`
    SELECT posts.*, users.username as author, categories.name as category_name 
    FROM posts 
    LEFT JOIN users ON posts.author_id = users.id 
    LEFT JOIN categories ON posts.category_id = categories.id
    ORDER BY posts.created_at DESC LIMIT 5
  `).all();

  res.render('admin/dashboard', { 
    title: 'Dashboard',
    postCount,
    publishedCount,
    draftCount,
    categoryCount,
    recentPosts
  });
});

// ============ POSTS ============

// List all posts
router.get('/posts', isAuthenticated, (req, res) => {
  const posts = db.prepare(`
    SELECT posts.*, users.username as author, categories.name as category_name 
    FROM posts 
    LEFT JOIN users ON posts.author_id = users.id 
    LEFT JOIN categories ON posts.category_id = categories.id
    ORDER BY posts.created_at DESC
  `).all();

  res.render('admin/posts', { title: 'All Posts', posts });
});

// Create post form
router.get('/posts/create', isAuthenticated, (req, res) => {
  const categories = db.prepare('SELECT * FROM categories ORDER BY name').all();
  res.render('admin/post-form', { title: 'Create Post', post: null, categories });
});

// Create post handler
router.post('/posts/create', isAuthenticated, upload.single('featured_image'), (req, res) => {
  const { title, content, excerpt, category_id, status } = req.body;
  
  let slug = slugify(title, { lower: true, strict: true });
  
  // Ensure unique slug
  const existing = db.prepare('SELECT id FROM posts WHERE slug = ?').get(slug);
  if (existing) {
    slug = slug + '-' + Date.now();
  }

  const featured_image = req.file ? '/uploads/' + req.file.filename : null;

  db.prepare(`
    INSERT INTO posts (title, slug, content, excerpt, featured_image, status, category_id, author_id) 
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(title, slug, content, excerpt || null, featured_image, status || 'draft', category_id || null, req.session.user.id);

  req.session.success = 'Post created successfully!';
  res.redirect('/admin/posts');
});

// Edit post form
router.get('/posts/edit/:id', isAuthenticated, (req, res) => {
  const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(req.params.id);
  if (!post) {
    req.session.error = 'Post not found';
    return res.redirect('/admin/posts');
  }
  const categories = db.prepare('SELECT * FROM categories ORDER BY name').all();
  res.render('admin/post-form', { title: 'Edit Post', post, categories });
});

// Update post handler
router.post('/posts/edit/:id', isAuthenticated, upload.single('featured_image'), (req, res) => {
  const { title, content, excerpt, category_id, status } = req.body;
  const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(req.params.id);
  
  if (!post) {
    req.session.error = 'Post not found';
    return res.redirect('/admin/posts');
  }

  let slug = slugify(title, { lower: true, strict: true });
  const existingSlug = db.prepare('SELECT id FROM posts WHERE slug = ? AND id != ?').get(slug, req.params.id);
  if (existingSlug) {
    slug = slug + '-' + Date.now();
  }

  const featured_image = req.file ? '/uploads/' + req.file.filename : post.featured_image;

  db.prepare(`
    UPDATE posts SET title = ?, slug = ?, content = ?, excerpt = ?, featured_image = ?, 
    status = ?, category_id = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?
  `).run(title, slug, content, excerpt || null, featured_image, status || 'draft', category_id || null, req.params.id);

  req.session.success = 'Post updated successfully!';
  res.redirect('/admin/posts');
});

// Delete post
router.post('/posts/delete/:id', isAuthenticated, (req, res) => {
  db.prepare('DELETE FROM posts WHERE id = ?').run(req.params.id);
  req.session.success = 'Post deleted successfully!';
  res.redirect('/admin/posts');
});

// ============ CATEGORIES ============

// List categories
router.get('/categories', isAuthenticated, (req, res) => {
  const categories = db.prepare(`
    SELECT categories.*, COUNT(posts.id) as post_count 
    FROM categories 
    LEFT JOIN posts ON categories.id = posts.category_id
    GROUP BY categories.id
    ORDER BY categories.name
  `).all();

  res.render('admin/categories', { title: 'Categories', categories });
});

// Create category
router.post('/categories/create', isAuthenticated, (req, res) => {
  const { name, description } = req.body;
  const slug = slugify(name, { lower: true, strict: true });

  const existing = db.prepare('SELECT id FROM categories WHERE slug = ?').get(slug);
  if (existing) {
    req.session.error = 'Category already exists';
    return res.redirect('/admin/categories');
  }

  db.prepare('INSERT INTO categories (name, slug, description) VALUES (?, ?, ?)').run(name, slug, description || null);
  req.session.success = 'Category created successfully!';
  res.redirect('/admin/categories');
});

// Delete category
router.post('/categories/delete/:id', isAuthenticated, (req, res) => {
  db.prepare('DELETE FROM categories WHERE id = ?').run(req.params.id);
  req.session.success = 'Category deleted successfully!';
  res.redirect('/admin/categories');
});

module.exports = router;
