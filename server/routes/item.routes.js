const router = require('express').Router();
const { getItems, createItem, deleteItem } = require('../controllers/item.controller');
const { protect, adminOnly } = require('../middlewares/auth.middleware');

router.get('/', getItems);
router.post('/', protect, adminOnly, createItem);
router.delete('/:id', protect, adminOnly, deleteItem);

module.exports = router;