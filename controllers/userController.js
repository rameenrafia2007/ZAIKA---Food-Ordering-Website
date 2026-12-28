const path = require('path');
const { pool } = require('../config/db');

// Dashboard: welcome + my orders + manage menu (the page you land on after login)
function dashboard(req, res) {
  res.sendFile(path.join(__dirname, '..', 'public', 'dashboard.html'));
}

function orders(req, res) {
  res.sendFile(path.join(__dirname, '..', 'public', 'orders.html'));
}

// JSON route so the pages can show who is logged in (read from the database)
async function me(req, res) {
  const result = await pool.query(
    'SELECT id, username, full_name, email, phone, branch, address FROM users WHERE id = $1',
    [req.session.userId]
  );
  const u = result.rows[0];
  if (!u) {
    return res.status(401).json({ error: 'Please login first' });
  }
  const name = (u.full_name || '').trim() || u.username;
  res.json({
    id: u.id,
    username: name.split(/\s+/)[0],      // first name, used in "Hi, ..."
    fullName: name,
    email: u.email || '',
    phone: u.phone || '',
    branch: u.branch || '',
    address: u.address || ''
  });
}

module.exports = { dashboard, orders, me };
