const express = require('express');
const router = express.Router();
const mainController = require('../controllers/mainController');

router.get('/', mainController.home);
router.get('/login', mainController.loginPage);
router.post('/login', mainController.login);
router.get('/register', mainController.registerPage);
router.post('/api/register', mainController.register);
router.get('/api/auth/me', mainController.authStatus);
router.get('/logout', mainController.logout);
router.get('/crash', mainController.crash);

module.exports = router;
