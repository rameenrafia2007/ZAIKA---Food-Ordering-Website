-- Zaika database for PostgreSQL
-- (The app also creates these tables by itself on start, this file is for pgAdmin / documentation)

CREATE TABLE IF NOT EXISTS users (
  id       SERIAL PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  full_name TEXT DEFAULT '',
  phone     TEXT DEFAULT '',
  email     TEXT DEFAULT '',
  branch    TEXT DEFAULT '',
  address   TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS menu_items (
  id          SERIAL PRIMARY KEY,
  name        TEXT NOT NULL,
  price       INTEGER NOT NULL CHECK (price > 0),
  category    TEXT NOT NULL DEFAULT 'Main',
  description TEXT DEFAULT '',
  image       TEXT DEFAULT '',
  tag         TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS orders (
  id           SERIAL PRIMARY KEY,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  menu_item_id INTEGER NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
  quantity     INTEGER NOT NULL CHECK (quantity > 0),
  address      TEXT NOT NULL,
  status       TEXT NOT NULL DEFAULT 'Pending',
  created_at   TIMESTAMP NOT NULL DEFAULT NOW()
);
