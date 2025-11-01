const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middlewares/auth.middleware');
const {
    createOrder,
    getOrder,
    getUserOrders,
    updateOrderStatus,
    getOrderAnalytics
} = require('../controllers/order.controller');

// Protected routes
router.use(protect);

// User routes
router.post('/', createOrder);
router.get('/', getUserOrders);
router.get('/:id', getOrder);

// Admin routes
router.use(authorize('admin', 'superadmin'));
router.patch('/:id/status', updateOrderStatus);
router.get('/analytics/dashboard', getOrderAnalytics);

module.exports = router;