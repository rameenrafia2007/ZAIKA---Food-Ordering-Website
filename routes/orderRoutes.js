const express = require('express');
const router = express.Router();
const { checkApiLogin } = require('../middleware/auth');
const { validateOrder } = require('../middleware/validate');
const orderController = require('../controllers/orderController');

// Every order route needs login
router.use(checkApiLogin);

router.get('/', orderController.getAll);
router.get('/:id', orderController.getOne);
router.post('/', validateOrder, orderController.create);
router.put('/:id', validateOrder, orderController.update);
router.delete('/:id', orderController.remove);

module.exports = router;
