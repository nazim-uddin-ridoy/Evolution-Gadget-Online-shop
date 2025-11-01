const express = require('express');
const router = express.Router();
const { protect } = require('../middlewares/auth.middleware');
const {
    initiatePayment,
    verifyPayment,
    handlePaymentWebhook
} = require('../controllers/payment.controller');

// Protected routes
router.post('/initiate', protect, initiatePayment);
router.post('/verify', protect, verifyPayment);

// Public webhook routes
router.post('/webhook/:provider', handlePaymentWebhook);

module.exports = router;