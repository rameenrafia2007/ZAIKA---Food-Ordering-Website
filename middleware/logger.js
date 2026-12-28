// Prints the method, the URL and the time of every request
function logger(req, res, next) {
  console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.url}`);
  next();
}

module.exports = logger;
