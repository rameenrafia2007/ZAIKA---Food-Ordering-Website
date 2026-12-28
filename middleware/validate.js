// Checks the body of POST / PUT requests before the controller runs
function validateMenuItem(req, res, next) {
  const { name, price } = req.body;

  if (!name || typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ error: 'name is required' });
  }
  if (!Number.isInteger(Number(price)) || Number(price) <= 0) {
    return res.status(400).json({ error: 'price must be a positive whole number' });
  }
  next();
}

function validateOrder(req, res, next) {
  const { quantity, address } = req.body;

  if (!Number.isInteger(Number(quantity)) || Number(quantity) <= 0) {
    return res.status(400).json({ error: 'quantity must be a positive whole number' });
  }
  if (!address || !String(address).trim()) {
    return res.status(400).json({ error: 'address is required' });
  }
  next();
}

module.exports = { validateMenuItem, validateOrder };
