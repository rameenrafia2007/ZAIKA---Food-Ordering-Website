require('dotenv').config();
const { Pool, Client } = require('pg');
const crypto = require('crypto');

// Connection settings come from the .env file
const settings = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD
};
const dbName = process.env.DB_NAME || 'zaika';

const pool = new Pool({ ...settings, database: dbName });

// If the database (for example "zaika") does not exist yet, create it.
// So you do not have to create it by hand in pgAdmin.
async function ensureDatabase() {
  if (!/^[A-Za-z0-9_]+$/.test(dbName)) {
    throw new Error('DB_NAME may only contain letters, numbers and underscore');
  }
  const admin = new Client({ ...settings, database: 'postgres' });
  await admin.connect();
  try {
    const found = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
    if (found.rows.length === 0) {
      await admin.query('CREATE DATABASE ' + dbName);
      console.log('Database "' + dbName + '" created');
    }
  } finally {
    await admin.end();
  }
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 32).toString('hex');
  return salt + ':' + hash;
}

function checkPassword(password, stored) {
  const [salt, hash] = stored.split(':');
  const test = crypto.scryptSync(password, salt, 32).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(test, 'hex'));
}

// Create the tables if they are not there yet, then add starting data
// PostgreSQL calls are async, so this function is async too.
async function init() {
  await ensureDatabase();
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id       SERIAL PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL
    );

    -- extra columns for the registration form (safe to run again)
    ALTER TABLE users ADD COLUMN IF NOT EXISTS full_name TEXT DEFAULT '';
    ALTER TABLE users ADD COLUMN IF NOT EXISTS phone     TEXT DEFAULT '';
    ALTER TABLE users ADD COLUMN IF NOT EXISTS email     TEXT DEFAULT '';
    ALTER TABLE users ADD COLUMN IF NOT EXISTS branch    TEXT DEFAULT '';
    ALTER TABLE users ADD COLUMN IF NOT EXISTS address   TEXT DEFAULT '';

    CREATE TABLE IF NOT EXISTS menu_items (
      id          SERIAL PRIMARY KEY,
      name        TEXT NOT NULL,
      price       INTEGER NOT NULL CHECK (price > 0),
      category    TEXT NOT NULL DEFAULT 'Main',
      description TEXT DEFAULT ''
    );

    -- extra columns so the menu cards can show a photo and a small tag
    ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS image TEXT DEFAULT '';
    ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS tag   TEXT DEFAULT '';

    CREATE TABLE IF NOT EXISTS orders (
      id           SERIAL PRIMARY KEY,
      user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      menu_item_id INTEGER NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
      quantity     INTEGER NOT NULL CHECK (quantity > 0),
      address      TEXT NOT NULL,
      status       TEXT NOT NULL DEFAULT 'Pending',
      created_at   TIMESTAMP NOT NULL DEFAULT NOW()
    );
  `);

  const users = await pool.query('SELECT COUNT(*)::int AS c FROM users');
  if (users.rows[0].c === 0) {
    await pool.query('INSERT INTO users (username, password) VALUES ($1, $2), ($3, $4)', [
      'ali', hashPassword('1234'),
      'sara', hashPassword('1234')
    ]);
  }

  const items = await pool.query('SELECT COUNT(*)::int AS c FROM menu_items');
  if (items.rows[0].c === 0) {
    const sql = `INSERT INTO menu_items (name, price, category, description, image, tag)
                 VALUES ($1, $2, $3, $4, $5, $6)`;
    const dishes = [
      ['Chicken Biryani',     650,  'Desi',      'Fragrant basmati, tender chicken, secret spice blend.',      'images/biryani.jpg',      'Bestseller'],
      ['Mutton Karahi',       1850, 'Desi',      'Wok-cooked with tomatoes, green chilli and fresh ginger.',   'images/karahi.jpg',       'Spicy'],
      ['Seekh Kebab Platter', 780,  'BBQ',       'Charcoal-grilled kebabs with mint chutney and naan.',        'images/kebab.jpg',        ''],
      ['Chicken Tikka',       720,  'BBQ',       'Yogurt-marinated, smoky and juicy, served with raita.',      'images/chicken-tikka.jpg','Fresh'],
      ['Zinger Smash Burger', 550,  'Fast food', 'Crispy fillet, melted cheese, house chilli sauce.',          'images/burger.jpg',       'Spicy'],
      ['Fajita Pizza',        1200, 'Fast food', 'Stone-baked crust loaded with smoky fajita chicken.',        'images/pizza.jpg',        ''],
      ['Molten Choco Cake',   420,  'Sweet',     'Warm centre, rich dark chocolate, vanilla scoop.',           'images/choco-cake.jpg',   'New'],
      ['Kulfi Falooda',       350,  'Sweet',     'Creamy kulfi, rose syrup, vermicelli and crunchy nuts.',     'images/kulfi.jpg',        '']
    ];
    for (const d of dishes) {
      await pool.query(sql, d);
    }
  }
}

// PostgreSQL gives an error if the id in the URL is not a number (like /api/menu/abc).
// This helper turns such an id into a normal "not found".
function validId(value) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 && n <= 2147483647;
}

module.exports = { pool, init, validId, checkPassword, hashPassword };
