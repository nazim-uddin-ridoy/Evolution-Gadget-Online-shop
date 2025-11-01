const PaymentService = require('../services/payment.service');
const Order = require('../models/order.model');
const User = require('../models/user.model');

// @desc    Initiate payment
// @route   POST /api/payments/initiate
// @access  Private
exports.initiatePayment = async (req, res) => {
    try {
        const { orderId, paymentMethod } = req.body;
        
        // Get order details
        const order = await Order.findById(orderId);
        if (!order) {
            return res.status(404).json({
                status: 'error',
                message: 'Order not found'
            });
        }

        let paymentResponse;
        switch (paymentMethod) {
            case 'bkash':
                paymentResponse = await PaymentService.initiateBkashPayment(
                    order.totalAmount,
                    order.orderNumber
                );
                break;

            case 'nagad':
                paymentResponse = await PaymentService.initiateNagadPayment(
                    order.totalAmount,
                    order.orderNumber
                );
                break;

            case 'card':
                paymentResponse = await PaymentService.initiateStripePayment(
                    order.totalAmount,
                    'bdt',
                    {
                        orderId: order.orderNumber,
                        customerEmail: req.user.email
                    }
                );
                break;

            case 'sslcommerz':
                paymentResponse = await PaymentService.initiateSSLCommerzPayment({
                    amount: order.totalAmount,
                    orderId: order.orderNumber,
                    customerName: req.user.name,
                    customerEmail: req.user.email,
                    customerPhone: req.user.phone
                });
                break;

            default:
                return res.status(400).json({
                    status: 'error',
                    message: 'Invalid payment method'
                });
        }

        // Update order with payment details
        order.paymentMethod = {
            type: paymentMethod,
            status: 'pending'
        };
        await order.save();

        res.status(200).json({
            status: 'success',
            data: paymentResponse
        });
    } catch (error) {
        res.status(500).json({
            status: 'error',
            message: error.message
        });
    }
};

// @desc    Verify payment
// @route   POST /api/payments/verify
// @access  Private
exports.verifyPayment = async (req, res) => {
    try {
        const { paymentId, paymentMethod, orderId } = req.body;

        const order = await Order.findById(orderId);
        if (!order) {
            return res.status(404).json({
                status: 'error',
                message: 'Order not found'
            });
        }

        let verificationResponse;
        switch (paymentMethod) {
            case 'bkash':
                verificationResponse = await PaymentService.verifyBkashPayment(paymentId);
                break;

            case 'nagad':
                verificationResponse = await PaymentService.verifyNagadPayment(paymentId);
                break;

            default:
                return res.status(400).json({
                    status: 'error',
                    message: 'Invalid payment method'
                });
        }

        if (verificationResponse.status === 'Completed' || 
            verificationResponse.status === 'Success') {
            // Update order status
            order.paymentMethod.status = 'completed';
            order.status = 'confirmed';
            await order.save();

            // Add loyalty points
            const loyaltyPoints = Math.floor(order.totalAmount / 100); // 1 point per 100 BDT
            await User.findByIdAndUpdate(req.user.id, {
                $inc: { loyaltyPoints: loyaltyPoints }
            });
        }

        res.status(200).json({
            status: 'success',
            data: {
                verification: verificationResponse,
                order: order
            }
        });
    } catch (error) {
        res.status(500).json({
            status: 'error',
            message: error.message
        });
    }
};

// @desc    Handle payment webhook
// @route   POST /api/payments/webhook/:provider
// @access  Public
exports.handlePaymentWebhook = async (req, res) => {
    try {
        const { provider } = req.params;
        
        switch (provider) {
            case 'stripe':
                // Verify Stripe webhook signature
                const stripe = require('stripe')(paymentConfig.stripe.secretKey);
                const sig = req.headers['stripe-signature'];
                const event = stripe.webhooks.constructEvent(
                    req.rawBody,
                    sig,
                    paymentConfig.stripe.webhookSecret
                );

                if (event.type === 'payment_intent.succeeded') {
                    const orderId = event.data.object.metadata.orderId;
                    await this.updateOrderPaymentStatus(orderId, 'completed');
                }
                break;

            case 'bkash':
                // Handle bKash webhook
                const bkashData = req.body;
                if (bkashData.status === 'Completed') {
                    await this.updateOrderPaymentStatus(bkashData.merchantInvoiceNumber, 'completed');
                }
                break;

            case 'nagad':
                // Handle Nagad webhook
                const nagadData = req.body;
                if (nagadData.status === 'Success') {
                    await this.updateOrderPaymentStatus(nagadData.orderId, 'completed');
                }
                break;
        }

        res.status(200).json({ received: true });
    } catch (error) {
        res.status(400).json({
            status: 'error',
            message: error.message
        });
    }
};

// Helper method to update order payment status
exports.updateOrderPaymentStatus = async (orderId, status) => {
    const order = await Order.findOne({ orderNumber: orderId });
    if (order) {
        order.paymentMethod.status = status;
        if (status === 'completed') {
            order.status = 'confirmed';
            
            // Add loyalty points
            const loyaltyPoints = Math.floor(order.totalAmount / 100);
            await User.findByIdAndUpdate(order.user, {
                $inc: { loyaltyPoints: loyaltyPoints }
            });
        }
        await order.save();
    }
};