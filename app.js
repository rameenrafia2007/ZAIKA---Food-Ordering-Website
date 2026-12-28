const path = require('path');
const express = require('express');
const session = require('express-session');

require('dotenv').config();
const { init } = require('./config/db');
const logger = require('./middleware/logger');
const errorHandler = require('./middleware/errorHandler');
const mainRoutes = require('./routes/mainRoutes');
const userRoutes = require('./routes/userRoutes');
const menuRoutes = require('./routes/menuRoutes');
const orderRoutes = require('./routes/orderRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(logger);
app.use(express.json());                          // reads JSON bodies (API)
app.use(express.urlencoded({ extended: false })); // reads the login form
app.use(express.static(path.join(__dirname, 'public')));

app.use(session({
  name: 'zaika.sid',
  secret: process.env.SESSION_SECRET || 'mysecretkey',
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 1000 * 60 * 30,   // 30 minutes
    path: '/',
    httpOnly: true,
    secure: false,            // false because we use http on localhost
    sameSite: 'lax'
  }
}));

app.use('/', mainRoutes);
app.use('/user', userRoutes);
app.use('/api/menu', menuRoutes);
app.use('/api/orders', orderRoutes);

app.use(errorHandler);

// Create the tables first, then start the server
if (require.main === module) {
  init()
    .then(() => {
      app.listen(PORT, () => {
        console.log('Connected to PostgreSQL');
        console.log('Server started on http://localhost:' + PORT);
      });
    })
    .catch((err) => {
      console.error('Could not connect to PostgreSQL:', err.message);
      process.exit(1);
    });
}

module.exports = app;
