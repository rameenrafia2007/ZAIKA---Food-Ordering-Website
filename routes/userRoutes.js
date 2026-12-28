const express = require('express');
const router = express.Router();
const { checkLogin } = require('../middleware/auth');
const userController = require('../controllers/userController');

router.use(checkLogin);

router.get('/dashboard', userController.dashboard);
router.get('/orders', userController.orders);
router.get('/me', userController.me);

module.exports = router;
