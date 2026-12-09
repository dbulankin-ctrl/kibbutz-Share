const router = require('express').Router();
const { createRequest, getMyRequests, getAllRequests, updateStatus } = require('../controllers/request.controller');
const { protect, adminOnly } = require('../middlewares/auth.middleware');

router.post('/', protect, createRequest);
router.get('/my', protect, getMyRequests);
router.get('/', protect, adminOnly, getAllRequests);
router.patch('/:id', protect, adminOnly, updateStatus);

module.exports = router;