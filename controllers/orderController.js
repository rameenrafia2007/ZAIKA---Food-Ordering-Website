const { pool, validId } = require('../config/db');

const STATUSES = ['Pending', 'Preparing', 'Delivered', 'Cancelled'];

const selectOrder = `
  SELECT o.id, o.menu_item_id, m.name AS item_name, m.price,
         o.quantity, m.price * o.quantity AS total,
         o.address, o.status, o.created_at
  FROM orders o
  JOIN menu_items m ON m.id = o.menu_item_id
`;

// READ all of my orders -> GET /api/orders
async function getAll(req, res) {
  const result = await pool.query(
    selectOrder + ' WHERE o.user_id = $1 ORDER BY o.id DESC',
    [req.session.userId]
  );
  res.json(result.rows);
}

// READ one -> GET /api/orders/:id
async function getOne(req, res) {
  if (!validId(req.params.id)) {
    return res.status(404).json({ error: 'Order not found' });
  }
  const result = await pool.query(
    selectOrder + ' WHERE o.id = $1 AND o.user_id = $2',
    [req.params.id, req.session.userId]
  );
  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Order not found' });
  }
  res.json(result.rows[0]);
}

// CREATE -> POST /api/orders
async function create(req, res) {
  const { menu_item_id, quantity, address } = req.body;

  if (!validId(menu_item_id)) {
    return res.status(400).json({ error: 'menu_item_id does not exist' });
  }
  const item = await pool.query('SELECT id FROM menu_items WHERE id = $1', [menu_item_id]);
  if (item.rows.length === 0) {
    return res.status(400).json({ error: 'menu_item_id does not exist' });
  }

  const inserted = await pool.query(
    `INSERT INTO orders (user_id, menu_item_id, quantity, address)
     VALUES ($1, $2, $3, $4) RETURNING id`,
    [req.session.userId, item.rows[0].id, Number(quantity), String(address).trim()]
  );

  const order = await pool.query(selectOrder + ' WHERE o.id = $1', [inserted.rows[0].id]);
  res.status(201).json(order.rows[0]);
}

// UPDATE -> PUT /api/orders/:id
async function update(req, res) {
  const { quantity, address, status } = req.body;

  if (status && !STATUSES.includes(status)) {
    return res.status(400).json({ error: 'status must be one of: ' + STATUSES.join(', ') });
  }
  if (!validId(req.params.id)) {
    return res.status(404).json({ error: 'Order not found' });
  }

  const result = await pool.query(
    `UPDATE orders SET quantity = $1, address = $2, status = COALESCE($3, status)
     WHERE id = $4 AND user_id = $5`,
    [Number(quantity), String(address).trim(), status || null, req.params.id, req.session.userId]
  );

  if (result.rowCount === 0) {
    return res.status(404).json({ error: 'Order not found' });
  }
  const order = await pool.query(selectOrder + ' WHERE o.id = $1', [req.params.id]);
  res.json(order.rows[0]);
}

// DELETE -> DELETE /api/orders/:id
async function remove(req, res) {
  if (!validId(req.params.id)) {
    return res.status(404).json({ error: 'Order not found' });
  }
  const result = await pool.query(
    'DELETE FROM orders WHERE id = $1 AND user_id = $2',
    [req.params.id, req.session.userId]
  );

  if (result.rowCount === 0) {
    return res.status(404).json({ error: 'Order not found' });
  }
  res.json({ message: 'Order deleted' });
}

module.exports = { getAll, getOne, create, update, remove };
