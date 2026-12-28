// Four parameters, so Express knows this is the error handler
function errorHandler(err, req, res, next) {
  console.error('Error:', err.message);
  if (req.originalUrl.startsWith('/api/')) {
    return res.status(500).json({ error: 'Something went wrong on the server' });
  }
  res.status(500).send('<h1>500</h1><p>Something went wrong on the server.</p>');
}

module.exports = errorHandler;
