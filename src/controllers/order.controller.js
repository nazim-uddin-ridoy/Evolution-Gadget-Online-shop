const Order = require('../models/order.model');
const Product = require('../models/product.model');
const User = require('../models/user.model');
const NotificationService = require('../services/notification.service');

// @desc    Create new order
// @route   POST /api/orders
// @access  Private
exports.createOrder = async (req, res) => {
    try {
        const { items, shippingAddress, paymentMethod, shippingMethod } = req.body;

        // Validate stock and calculate total
        let totalAmount = 0;
        const orderItems = [];

        for (const item of items) {
            const product = await Product.findById(item.product);
            if (!product) {
                return res.status(404).json({
                    status: 'error',
                    message: `Product ${item.product} not found`
                });
            }

            if (product.stock < item.quantity) {
                return res.status(400).json({
                    status: 'error',
                    message: `Insufficient stock for ${product.name.en}`
                });
            }

            const itemPrice = product.price.sale || product.price.regular;
            orderItems.push({
                product: product._id,
                quantity: item.quantity,
                price: itemPrice
            });

            totalAmount += itemPrice * item.quantity;
        }

        // Add shipping cost
        const shippingCost = shippingMethod === 'express' ? 150 : 100;
        totalAmount += shippingCost;

        // Create order
        const order = await Order.create({
            user: req.user._id,
            items: orderItems,
            totalAmount,
            shippingAddress,
            paymentMethod: {
                type: paymentMethod,
                status: 'pending'
            },
            shipping: {
                method: shippingMethod,
                cost: shippingCost
            }
        });

        // Update product stock
        for (const item of orderItems) {
            await Product.findByIdAndUpdate(item.product, {
                $inc: { stock: -item.quantity }
            });
        }

        // Send notifications
        await NotificationService.sendOrderConfirmation(order, req.user);

        res.status(201).json({
            status: 'success',
            data: { order }
        });
    } catch (error) {
        res.status(400).json({
            status: 'error',
            message: error.message
        });
    }
};

// @desc    Get order by ID
// @route   GET /api/orders/:id
// @access  Private
exports.getOrder = async (req, res) => {
    try {
        const order = await Order.findById(req.params.id)
            .populate('user', 'name email phone')
            .populate('items.product', 'name images price');

        if (!order) {
            return res.status(404).json({
                status: 'error',
                message: 'Order not found'
            });
        }

        // Check if user has access to this order
        if (order.user._id.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({
                status: 'error',
                message: 'Not authorized to access this order'
            });
        }

        res.status(200).json({
            status: 'success',
            data: { order }
        });
    } catch (error) {
        res.status(400).json({
            status: 'error',
            message: error.message
        });
    }
};

// @desc    Get user orders
// @route   GET /api/orders
// @access  Private
exports.getUserOrders = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const status = req.query.status;

        const query = { user: req.user._id };
        if (status) query.status = status;

        const orders = await Order.find(query)
            .sort('-createdAt')
            .skip((page - 1) * limit)
            .limit(limit)
            .populate('items.product', 'name images price');

        const total = await Order.countDocuments(query);

        res.status(200).json({
            status: 'success',
            data: {
                orders,
                pagination: {
                    page,
                    limit,
                    total,
                    pages: Math.ceil(total / limit)
                }
            }
        });
    } catch (error) {
        res.status(400).json({
            status: 'error',
            message: error.message
        });
    }
};

// @desc    Update order status
// @route   PATCH /api/orders/:id/status
// @access  Private/Admin
exports.updateOrderStatus = async (req, res) => {
    try {
        const { status, trackingNumber, estimatedDelivery } = req.body;
        const order = await Order.findById(req.params.id)
            .populate('user', 'name email phone preferredLanguage');

        if (!order) {
            return res.status(404).json({
                status: 'error',
                message: 'Order not found'
            });
        }

        order.status = status;
        if (status === 'shipped') {
            order.shipping.trackingNumber = trackingNumber;
            order.shipping.estimatedDelivery = estimatedDelivery;
        }

        await order.save();

        // Send notification
        await NotificationService.sendOrderStatusUpdate(order, order.user);

        res.status(200).json({
            status: 'success',
            data: { order }
        });
    } catch (error) {
        res.status(400).json({
            status: 'error',
            message: error.message
        });
    }
};

// @desc    Get order analytics
// @route   GET /api/orders/analytics
// @access  Private/Admin
exports.getOrderAnalytics = async (req, res) => {
    try {
        const { startDate, endDate } = req.query;
        const dateFilter = {};
        
        if (startDate && endDate) {
            dateFilter.createdAt = {
                $gte: new Date(startDate),
                $lte: new Date(endDate)
            };
        }

        const [
            orderStats,
            dailySales,
            topProducts,
            paymentMethodStats,
            customerStats
        ] = await Promise.all([
            // Overall order statistics
            Order.aggregate([
                { $match: dateFilter },
                {
                    $group: {
                        _id: null,
                        totalOrders: { $sum: 1 },
                        totalRevenue: { $sum: '$totalAmount' },
                        averageOrderValue: { $avg: '$totalAmount' }
                    }
                }
            ]),

            // Daily sales data
            Order.aggregate([
                { $match: dateFilter },
                {
                    $group: {
                        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
                        orders: { $sum: 1 },
                        revenue: { $sum: '$totalAmount' }
                    }
                },
                { $sort: { _id: 1 } }
            ]),

            // Top selling products
            Order.aggregate([
                { $match: dateFilter },
                { $unwind: '$items' },
                {
                    $group: {
                        _id: '$items.product',
                        totalSold: { $sum: '$items.quantity' },
                        revenue: { $sum: { $multiply: ['$items.quantity', '$items.price'] } }
                    }
                },
                { $sort: { totalSold: -1 } },
                { $limit: 10 },
                {
                    $lookup: {
                        from: 'products',
                        localField: '_id',
                        foreignField: '_id',
                        as: 'product'
                    }
                },
                { $unwind: '$product' }
            ]),

            // Payment method statistics
            Order.aggregate([
                { $match: dateFilter },
                {
                    $group: {
                        _id: '$paymentMethod.type',
                        count: { $sum: 1 },
                        total: { $sum: '$totalAmount' }
                    }
                }
            ]),

            // Customer statistics
            Order.aggregate([
                { $match: dateFilter },
                {
                    $group: {
                        _id: '$user',
                        orderCount: { $sum: 1 },
                        totalSpent: { $sum: '$totalAmount' }
                    }
                },
                { $sort: { totalSpent: -1 } },
                { $limit: 10 },
                {
                    $lookup: {
                        from: 'users',
                        localField: '_id',
                        foreignField: '_id',
                        as: 'user'
                    }
                },
                { $unwind: '$user' }
            ])
        ]);

        res.status(200).json({
            status: 'success',
            data: {
                orderStats: orderStats[0],
                dailySales,
                topProducts,
                paymentMethodStats,
                customerStats
            }
        });
    } catch (error) {
        res.status(400).json({
            status: 'error',
            message: error.message
        });
    }
};

// @desc    Get all orders (admin)
// @route   GET /api/admin/orders
// @access  Private/Admin
exports.getAllOrders = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const status = req.query.status;

        const query = {};
        if (status) query.status = status;

        const orders = await Order.find(query)
            .sort('-createdAt')
            .skip((page - 1) * limit)
            .limit(limit)
            .populate('user', 'name email phone')
            .populate('items.product', 'name images price');

        const total = await Order.countDocuments(query);

        res.status(200).json({
            status: 'success',
            data: {
                orders,
                pagination: {
                    page,
                    limit,
                    total,
                    pages: Math.ceil(total / limit)
                }
            }
        });
    } catch (error) {
        res.status(400).json({
            status: 'error',
            message: error.message
        });
    }
};

// @desc    Initiate refund for an order
// @route   POST /api/admin/orders/:id/refund
// @access  Private/Admin
exports.initiateRefund = async (req, res) => {
    try {
        const { amount, reason } = req.body;
        const order = await Order.findById(req.params.id)
            .populate('user', 'name email phone');

        if (!order) {
            return res.status(404).json({
                status: 'error',
                message: 'Order not found'
            });
        }

        if (order.status === 'refunded') {
            return res.status(400).json({
                status: 'error',
                message: 'Order has already been refunded'
            });
        }

        // Update order status and add refund details
        order.status = 'refunded';
        order.refund = {
            amount: amount || order.totalAmount,
            reason,
            date: new Date(),
            status: 'completed'
        };

        await order.save();

        // Send notification to customer
        await NotificationService.sendRefundConfirmation(order, order.user);

        res.status(200).json({
            status: 'success',
            data: { order }
        });
    } catch (error) {
        res.status(400).json({
            status: 'error',
            message: error.message
        });
    }
};