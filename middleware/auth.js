// For pages: send the user to the login page
function checkLogin(req, res, next) {
  if (req.session.userId) {
    return next();
  }
  res.redirect('/login');
}

// For the API: send a JSON error, because a redirect is no use to fetch()
function checkApiLogin(req, res, next) {
  if (req.session.userId) {
    return next();
  }
  res.status(401).json({ error: 'Please login first' });
}

module.exports = { checkLogin, checkApiLogin };
