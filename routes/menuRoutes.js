const express = require('express');
const router = express.Router();
const { checkApiLogin } = require('../middleware/auth');
const { validateMenuItem } = require('../middleware/validate');
const menuController = require('../controllers/menuController');

// Anyone can read the menu
router.get('/', menuController.getAll);
router.get('/:id', menuController.getOne);

// Only a logged in user can change it
router.post('/', checkApiLogin, validateMenuItem, menuController.create);
router.put('/:id', checkApiLogin, validateMenuItem, menuController.update);
router.delete('/:id', checkApiLogin, menuController.remove);

module.exports = router;
