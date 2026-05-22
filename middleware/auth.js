// Check if user is authenticated
function isAuthenticated(req, res, next) {
  if (req.session && req.session.user) return next();
  res.redirect('/admin/login');
}

// Check for specific roles
function hasRole(...roles) {
  return (req, res, next) => {
    if (!req.session || !req.session.user) return res.redirect('/admin/login');
    if (roles.includes(req.session.user.role) || req.session.user.role === 'admin') return next();
    res.status(403).render('admin/error', {
      title: 'Access Denied',
      message: 'You do not have permission to access this section.',
      user: req.session.user
    });
  };
}

// Make user & flash messages available in templates
function setLocals(req, res, next) {
  res.locals.user = req.session ? req.session.user || null : null;
  res.locals.success = req.session ? req.session.success || null : null;
  res.locals.error = req.session ? req.session.error || null : null;
  if (req.session) {
    delete req.session.success;
    delete req.session.error;
  }
  next();
}

module.exports = { isAuthenticated, hasRole, setLocals };
