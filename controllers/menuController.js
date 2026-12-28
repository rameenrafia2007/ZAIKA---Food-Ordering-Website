const { pool, validId } = require('../config/db');

// READ all  -> GET /api/menu
async function getAll(req, res) {
  const result = await pool.query('SELECT * FROM menu_items ORDER BY id');
  res.json(result.rows);
}

// READ one  -> GET /api/menu/:id
async function getOne(req, res) {
  if (!validId(req.params.id)) {
    return res.status(404).json({ error: 'Menu item not found' });
  }
  const result = await pool.query('SELECT * FROM menu_items WHERE id = $1', [req.params.id]);
  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Menu item not found' });
  }
  res.json(result.rows[0]);
}

// CREATE    -> POST /api/menu
async function create(req, res) {
  const { name, price, category = 'Main', description = '', image = '', tag = '' } = req.body;
  // RETURNING * gives back the new row, so no second query is needed
  const result = await pool.query(
    'INSERT INTO menu_items (name, price, category, description, image, tag) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
    [name.trim(), Number(price), category, description, image, tag]
  );
  res.status(201).json(result.rows[0]);
}

// UPDATE    -> PUT /api/menu/:id
async function update(req, res) {
  if (!validId(req.params.id)) {
    return res.status(404).json({ error: 'Menu item not found' });
  }
  const { name, price, category = 'Main', description = '', image = '', tag = '' } = req.body;
  const result = await pool.query(
    `UPDATE menu_items SET name = $1, price = $2, category = $3, description = $4, image = $5, tag = $6
     WHERE id = $7 RETURNING *`,
    [name.trim(), Number(price), category, description, image, tag, req.params.id]
  );
  if (result.rowCount === 0) {
    return res.status(404).json({ error: 'Menu item not found' });
  }
  res.json(result.rows[0]);
}

// DELETE    -> DELETE /api/menu/:id
async function remove(req, res) {
  if (!validId(req.params.id)) {
    return res.status(404).json({ error: 'Menu item not found' });
  }
  const result = await pool.query('DELETE FROM menu_items WHERE id = $1', [req.params.id]);
  if (result.rowCount === 0) {
    return res.status(404).json({ error: 'Menu item not found' });
  }
  res.json({ message: 'Menu item deleted' });
}

module.exports = { getAll, getOne, create, update, remove };
