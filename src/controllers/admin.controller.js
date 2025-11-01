const User = require('../models/user.model');
const Order = require('../models/order.model');
const Product = require('../models/product.model');
const Category = require('../models/category.model');
const Brand = require('../models/brand.model');
const Promotion = require('../models/promotion.model');
const { uploadToCloudinary, deleteFromCloudinary } = require('../services/upload.service');
const { sendNotification } = require('../services/notification.service');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');

// Auth Controllers
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;
        
        // Find user and check role
        const user = await User.findOne({ email }).select('+password');
        if (!user || !['admin', 'superadmin'].includes(user.role)) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        // Check password
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        // Generate token
        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
            expiresIn: process.env.JWT_EXPIRES_IN
        });

        // Remove password from response
        user.password = undefined;

        res.status(200).json({
            token,
            user
        });
    } catch (error) {
        res.status(500).json({ message: 'Login failed', error: error.message });
    }
};

exports.logout = async (req, res) => {
    try {
        res.cookie('token', 'none', {
            expires: new Date(Date.now() + 10 * 1000),
            httpOnly: true
        });
        res.status(200).json({ message: 'Logged out successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Logout failed', error: error.message });
    }
};

// Get admin profile
exports.getProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('-password');
        res.json(user);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Update admin profile
exports.updateProfile = async (req, res) => {
    try {
        const updatedUser = await User.findByIdAndUpdate(
            req.user.id,
            {
                $set: {
                    name: req.body.name,
                    email: req.body.email,
                    phone: req.body.phone,
                    avatar: req.file ? `/uploads/avatars/${req.file.filename}` : req.body.avatar
                }
            },
            { new: true }
        ).select('-password');

        res.json(updatedUser);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Dashboard Controllers
exports.getRevenueStats = async (req, res) => {
    try {
        const monthlyRevenue = await Order.aggregate([
            { $match: { status: 'completed' } },
            {
                $group: {
                    _id: {
                        year: { $year: '$createdAt' },
                        month: { $month: '$createdAt' }
                    },
                    revenue: { $sum: '$totalAmount' }
                }
            },
            { $sort: { '_id.year': 1, '_id.month': 1 } }
        ]);

        const categoryRevenue = await Order.aggregate([
            { $unwind: '$items' },
            {
                $lookup: {
                    from: 'products',
                    localField: 'items.productId',
                    foreignField: '_id',
                    as: 'product'
                }
            },
            { $unwind: '$product' },
            {
                $lookup: {
                    from: 'categories',
                    localField: 'product.category',
                    foreignField: '_id',
                    as: 'category'
                }
            },
            { $unwind: '$category' },
            {
                $group: {
                    _id: '$category.name',
                    revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } }
                }
            }
        ]);

        res.json({
            monthlyRevenue,
            categoryRevenue
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Customer Management Controllers
exports.getAllCustomers = async (req, res) => {
    try {
        const customers = await User.find({ role: 'user' })
            .select('-password')
            .sort('-createdAt');
        res.json(customers);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getCustomer = async (req, res) => {
    try {
        const customer = await User.findById(req.params.id).select('-password');
        if (!customer) {
            return res.status(404).json({ message: 'Customer not found' });
        }
        res.json(customer);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.updateCustomerStatus = async (req, res) => {
    try {
        const { status } = req.body;
        const customer = await User.findByIdAndUpdate(
            req.params.id,
            { status },
            { new: true }
        ).select('-password');

        if (!customer) {
            return res.status(404).json({ message: 'Customer not found' });
        }

        res.json(customer);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Promotion Management Controllers
exports.getAllPromotions = async (req, res) => {
    try {
        const promotions = await Promotion.find().sort('-createdAt');
        res.json(promotions);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.createPromotion = async (req, res) => {
    try {
        let bannerUrl = null;
        if (req.file) {
            bannerUrl = `/uploads/promotions/${req.file.filename}`;
        }

        const promotion = new Promotion({
            ...req.body,
            banner: bannerUrl
        });

        await promotion.save();
        res.status(201).json(promotion);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.updatePromotion = async (req, res) => {
    try {
        let updateData = { ...req.body };

        if (req.file) {
            // Delete old banner if exists
            const promotion = await Promotion.findById(req.params.id);
            if (promotion && promotion.banner) {
                await deleteFromCloudinary(promotion.banner);
            }
            updateData.banner = `/uploads/promotions/${req.file.filename}`;
        }

        const updatedPromotion = await Promotion.findByIdAndUpdate(
            req.params.id,
            updateData,
            { new: true }
        );

        if (!updatedPromotion) {
            return res.status(404).json({ message: 'Promotion not found' });
        }

        res.json(updatedPromotion);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.deletePromotion = async (req, res) => {
    try {
        const promotion = await Promotion.findById(req.params.id);

        if (!promotion) {
            return res.status(404).json({ message: 'Promotion not found' });
        }

        // Delete banner if exists
        if (promotion.banner) {
            await deleteFromCloudinary(promotion.banner);
        }

        await promotion.deleteOne();
        res.json({ message: 'Promotion deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Get dashboard statistics
exports.getDashboardStats = async (req, res) => {
    try {
        const [totalSales, totalOrders, totalCustomers, pendingOrders, lowStockItems] = await Promise.all([
            Order.aggregate([{ $group: { _id: null, total: { $sum: "$totalAmount" } } }]),
            Order.countDocuments(),
            User.countDocuments({ role: 'customer' }),
            Order.countDocuments({ status: 'pending' }),
            Product.countDocuments({ stock: { $lt: 10 } })
        ]);

        // Calculate monthly revenue
        const startOfMonth = new Date();
        startOfMonth.setDate(1);
        startOfMonth.setHours(0, 0, 0, 0);
        
        const monthlyRevenue = await Order.aggregate([
            {
                $match: {
                    createdAt: { $gte: startOfMonth },
                    status: { $in: ['completed', 'delivered'] }
                }
            },
            {
                $group: {
                    _id: null,
                    total: { $sum: "$totalAmount" }
                }
            }
        ]);

        res.json({
            totalSales: totalSales[0]?.total || 0,
            totalOrders,
            totalCustomers,
            monthlyRevenue: monthlyRevenue[0]?.total || 0,
            pendingOrders,
            lowStockItems
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Get sales analytics
exports.getSalesAnalytics = async (req, res) => {
    try {
        const { period = 30 } = req.query;
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - period);

        const sales = await Order.aggregate([
            {
                $match: {
                    createdAt: { $gte: startDate },
                    status: { $in: ['completed', 'delivered'] }
                }
            },
            {
                $group: {
                    _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
                    amount: { $sum: "$totalAmount" }
                }
            },
            {
                $sort: { _id: 1 }
            }
        ]);

        res.json(sales.map(item => ({
            date: item._id,
            amount: item.amount
        })));
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Get top products
exports.getTopProducts = async (req, res) => {
    try {
        const topProducts = await Order.aggregate([
            {
                $unwind: "$items"
            },
            {
                $group: {
                    _id: "$items.productId",
                    quantity: { $sum: "$items.quantity" },
                    revenue: { $sum: { $multiply: ["$items.price", "$items.quantity"] } }
                }
            },
            {
                $sort: { revenue: -1 }
            },
            {
                $limit: 10
            },
            {
                $lookup: {
                    from: "products",
                    localField: "_id",
                    foreignField: "_id",
                    as: "product"
                }
            }
        ]);

        res.json(topProducts.map(item => ({
            name: item.product[0]?.name?.en || 'Unknown Product',
            revenue: item.revenue,
            quantity: item.quantity
        })));
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Get customer demographics
exports.getDemographics = async (req, res) => {
    try {
        const [ageGroups, locations] = await Promise.all([
            User.aggregate([
                {
                    $group: {
                        _id: {
                            $switch: {
                                branches: [
                                    { case: { $lt: ["$age", 25] }, then: "18-24" },
                                    { case: { $lt: ["$age", 35] }, then: "25-34" },
                                    { case: { $lt: ["$age", 45] }, then: "35-44" },
                                    { case: { $lt: ["$age", 55] }, then: "45-54" }
                                ],
                                default: "55+"
                            }
                        },
                        count: { $sum: 1 }
                    }
                }
            ]),
            User.aggregate([
                {
                    $group: {
                        _id: "$location",
                        count: { $sum: 1 }
                    }
                },
                {
                    $sort: { count: -1 }
                },
                {
                    $limit: 5
                }
            ])
        ]);

        res.json([
            ...ageGroups.map(group => ({
                label: group._id,
                value: group.count,
                type: 'age'
            })),
            ...locations.map(location => ({
                label: location._id || 'Unknown',
                value: location.count,
                type: 'location'
            }))
        ]);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Get recent activity
exports.getRecentActivity = async (req, res) => {
    try {
        const [recentOrders, recentUsers, recentProducts] = await Promise.all([
            Order.find()
                .sort({ createdAt: -1 })
                .limit(5)
                .populate('user', 'name'),
            User.find()
                .sort({ createdAt: -1 })
                .limit(5),
            Product.find()
                .sort({ createdAt: -1 })
                .limit(5)
        ]);

        const activities = [
            ...recentOrders.map(order => ({
                type: 'order',
                description: `New order #${order._id.toString().slice(-6)} from ${order.user?.name || 'Anonymous'}`,
                time: order.createdAt
            })),
            ...recentUsers.map(user => ({
                type: 'user',
                description: `New user registered: ${user.name}`,
                time: user.createdAt
            })),
            ...recentProducts.map(product => ({
                type: 'product',
                description: `New product added: ${product.name?.en || 'Unknown Product'}`,
                time: product.createdAt
            }))
        ].sort((a, b) => b.time - a.time)
        .slice(0, 10);

        res.json(activities);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Get users
exports.getUsers = async (req, res) => {
    try {
        const users = await User.find().select('-password');
        res.json(users);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Get products for admin
exports.getProducts = async (req, res) => {
    try {
        const products = await Product.find();
        res.json(products);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Get order analytics
exports.getOrderAnalytics = async (req, res) => {
    try {
        const [ordersByStatus, ordersByPayment] = await Promise.all([
            Order.aggregate([
                {
                    $group: {
                        _id: "$status",
                        count: { $sum: 1 },
                        revenue: { $sum: "$totalAmount" }
                    }
                }
            ]),
            Order.aggregate([
                {
                    $group: {
                        _id: "$paymentMethod",
                        count: { $sum: 1 },
                        revenue: { $sum: "$totalAmount" }
                    }
                }
            ])
        ]);

        res.json({
            byStatus: ordersByStatus,
            byPayment: ordersByPayment
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Update order status
exports.updateOrderStatus = async (req, res) => {
    try {
        const { orderId } = req.params;
        const { status } = req.body;

        const order = await Order.findByIdAndUpdate(
            orderId,
            { status },
            { new: true }
        );

        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }

        res.json(order);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
