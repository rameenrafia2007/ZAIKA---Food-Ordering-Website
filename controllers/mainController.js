const path = require('path');
const { pool, checkPassword, hashPassword } = require('../config/db');

function home(req, res) {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
}

function loginPage(req, res) {
  if (req.session.userId) {
    return res.redirect('/user/dashboard');   // already logged in
  }
  res.sendFile(path.join(__dirname, '..', 'public', 'login.html'));
}

function registerPage(req, res) {
  res.sendFile(path.join(__dirname, '..', 'public', 'register.html'));
}

// Users now come from the users table in the database
async function login(req, res) {
  const { username, password } = req.body;
  // The user can type the username (ali) or the email used at registration
  const result = await pool.query(
    'SELECT * FROM users WHERE username = $1 OR LOWER(email) = LOWER($1)',
    [String(username || '').trim()]
  );
  const user = result.rows[0];

  if (!user || !checkPassword(password || '', user.password)) {
    return res.redirect('/login?error=1');
  }

  req.session.userId = user.id;
  // show the first name (registered users log in with an email, so do not show that)
  req.session.username = (user.full_name || '').trim().split(/\s+/)[0] || user.username;
  res.redirect('/user/dashboard');     // personalised page after login
}

function logout(req, res) {
  req.session.destroy(() => {
    res.clearCookie('zaika.sid');
    res.redirect('/login');
  });
}

// Tells the pages if somebody is logged in (used by the navigation bar)
function authStatus(req, res) {
  if (req.session.userId) {
    return res.json({ loggedIn: true, id: req.session.userId, username: req.session.username });
  }
  res.json({ loggedIn: false });
}

// Registration form (register.html) -> POST /api/register
// The same rules as validation.js are checked again here, because
// JavaScript in the browser can be switched off or changed.
async function register(req, res) {
  const b = req.body || {};
  const fullName = String(b.fullName || '').trim();
  const phone = String(b.phone || '').trim();
  const email = String(b.email || '').trim().toLowerCase();
  const branch = String(b.branch || '').trim();
  const address = String(b.address || '').trim();
  const password = String(b.password || '');

  const errors = {};
  if (fullName.length < 3 || !/^[A-Za-z][A-Za-z .'-]*$/.test(fullName)) errors.fullName = 'Enter a valid name (letters only, at least 3).';
  if (!/^(03\d{9}|\+923\d{9})$/.test(phone.replace(/[\s-]/g, ''))) errors.phone = 'Enter a valid Pakistani number like 0300-1234567.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) errors.email = 'Enter a valid email like name@example.com.';
  if (!['Kamra', 'Attock', 'Nowshera'].includes(branch)) errors.branch = 'Please choose your nearest branch.';
  if (address.length < 10) errors.address = 'Please enter a fuller address (at least 10 characters).';
  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) errors.password = 'Password needs 8+ characters with a letter and a number.';
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ error: Object.values(errors)[0], errors });
  }

  const exists = await pool.query('SELECT 1 FROM users WHERE username = $1 OR LOWER(email) = $1', [email]);
  if (exists.rows.length > 0) {
    return res.status(409).json({ error: 'An account with this email already exists. Please log in.', errors: { email: 'This email is already registered.' } });
  }

  // The email is also used as the username
  const created = await pool.query(
    `INSERT INTO users (username, password, full_name, phone, email, branch, address)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id, username`,
    [email, hashPassword(password), fullName, phone, email, branch, address]
  );

  // Log the new customer in straight away
  req.session.userId = created.rows[0].id;
  req.session.username = fullName.split(/\s+/)[0];
  res.status(201).json({ message: 'Account created', id: created.rows[0].id });
}

function crash(req, res, next) {
  next(new Error('This error was made on purpose'));
}

module.exports = { home, loginPage, registerPage, login, logout, authStatus, register, crash };
