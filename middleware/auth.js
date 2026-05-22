// Middleware to check if user is authenticated
function isAuthenticated(req, res, next) {
  if (req.session && req.session.user) {
    return next();
  }
  res.redirect('/admin/login');
}

// Middleware to check if user is admin
function isAdmin(req, res, next) {
  if (req.session && req.session.user && req.session.user.role === 'admin') {
    return next();
  }
  res.status(403).render('admin/error', { 
    title: 'Access Denied', 
    message: 'You do not have permission to access this page.',
    user: req.session.user 
  });
}

// Make user available in all views
function setLocals(req, res, next) {
  res.locals.user = req.session.user || null;
  res.locals.success = req.session.success || null;
  res.locals.error = req.session.error || null;
  // Clear flash messages
  delete req.session.success;
  delete req.session.error;
  next();
}

module.exports = { isAuthenticated, isAdmin, setLocals };
