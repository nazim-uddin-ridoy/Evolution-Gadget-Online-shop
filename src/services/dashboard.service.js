const Order = require('../models/order.model');
const Product = require('../models/product.model');
const User = require('../models/user.model');
const socketService = require('./socket.service');
const mongoose = require('mongoose');

class DashboardService {
    static async getDashboardStats() {
        try {
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            const [
                todayOrders,
                todayRevenue,
                totalProducts,
                lowStockProducts,
                totalCustomers,
                recentOrders,
                topProducts,
                salesAnalytics,
                categoryStats
            ] = await Promise.all([
                // Today's orders count
                Order.countDocuments({
                    createdAt: { $gte: today }
                }),

                // Today's revenue
                Order.aggregate([
                    {
                        $match: {
                            createdAt: { $gte: today },
                            status: { $nin: ['cancelled', 'refunded'] }
                        }
                    },
                    {
                        $group: {
                            _id: null,
                            total: { $sum: '$pricing.total' }
                        }
                    }
                ]),

                // Total active products
                Product.countDocuments({ status: 'published' }),

                // Low stock products
                Product.countDocuments({ stock: { $lt: 10 } }),

                // Total customers
                User.countDocuments({ role: 'customer' }),

                // Recent orders
                Order.find()
                    .sort('-createdAt')
                    .limit(10)
                    .populate('user', 'name email')
                    .select('orderNumber status pricing createdAt'),

                // Top selling products
                Order.aggregate([
                    {
                        $match: {
                            status: { $nin: ['cancelled', 'refunded'] }
                        }
                    },
                    { $unwind: '$items' },
                    {
                        $group: {
                            _id: '$items.product',
                            totalSold: { $sum: '$items.quantity' },
                            revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } }
                        }
                    },
                    { $sort: { totalSold: -1 } },
                    { $limit: 5 },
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

                // Sales analytics for last 7 days
                Order.aggregate([
                    {
                        $match: {
                            createdAt: {
                                $gte: new Date(today - 7 * 24 * 60 * 60 * 1000)
                            },
                            status: { $nin: ['cancelled', 'refunded'] }
                        }
                    },
                    {
                        $group: {
                            _id: {
                                $dateToString: {
                                    format: '%Y-%m-%d',
                                    date: '$createdAt'
                                }
                            },
                            orders: { $sum: 1 },
                            revenue: { $sum: '$pricing.total' }
                        }
                    },
                    { $sort: { '_id': 1 } }
                ]),

                // Category-wise sales stats
                Order.aggregate([
                    {
                        $match: {
                            status: { $nin: ['cancelled', 'refunded'] }
                        }
                    },
                    { $unwind: '$items' },
                    {
                        $lookup: {
                            from: 'products',
                            localField: 'items.product',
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
                            _id: '$category._id',
                            category: { $first: '$category.name' },
                            totalSold: { $sum: '$items.quantity' },
                            revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } }
                        }
                    },
                    { $sort: { revenue: -1 } },
                    { $limit: 5 }
                ])
            ]);

            return {
                todayStats: {
                    orders: todayOrders,
                    revenue: todayRevenue[0]?.total || 0
                },
                generalStats: {
                    totalProducts,
                    lowStockProducts,
                    totalCustomers
                },
                recentOrders,
                topProducts,
                salesAnalytics,
                categoryStats
            };
        } catch (error) {
            console.error('Error getting dashboard stats:', error);
            throw error;
        }
    }

    static async startRealtimeUpdates() {
        try {
            const io = socketService.getIO();
            const adminRoom = 'role_admin';

            // Watch orders collection for changes
            const orderChangeStream = Order.watch();
            orderChangeStream.on('change', async (change) => {
                if (change.operationType === 'insert') {
                    // New order
                    const order = await Order.findById(change.fullDocument._id)
                        .populate('user', 'name email');
                    
                    io.to(adminRoom).emit('newOrder', {
                        order: {
                            _id: order._id,
                            orderNumber: order.orderNumber,
                            customer: order.user.name,
                            total: order.pricing.total,
                            status: order.status,
                            createdAt: order.createdAt
                        }
                    });
                } else if (change.operationType === 'update') {
                    // Order status update
                    const order = await Order.findById(change.documentKey._id)
                        .populate('user', 'name email');
                    
                    io.to(adminRoom).emit('orderUpdate', {
                        order: {
                            _id: order._id,
                            orderNumber: order.orderNumber,
                            status: order.status,
                            updatedAt: order.updatedAt
                        }
                    });
                }
            });

            // Watch products collection for stock updates
            const productChangeStream = Product.watch();
            productChangeStream.on('change', async (change) => {
                if (change.operationType === 'update' && change.updateDescription.updatedFields.stock !== undefined) {
                    const product = await Product.findById(change.documentKey._id);
                    
                    if (product.stock < 10) {
                        io.to(adminRoom).emit('lowStock', {
                            product: {
                                _id: product._id,
                                name: product.name,
                                stock: product.stock
                            }
                        });
                    }
                }
            });

            // Update dashboard stats periodically
            setInterval(async () => {
                try {
                    const stats = await this.getDashboardStats();
                    io.to(adminRoom).emit('dashboardStats', stats);
                } catch (error) {
                    console.error('Error updating dashboard stats:', error);
                }
            }, 60000); // Update every minute

            return true;
        } catch (error) {
            console.error('Error starting realtime updates:', error);
            throw error;
        }
    }

    static async getCustomStats(options) {
        try {
            const {
                startDate,
                endDate,
                groupBy = 'day',
                metrics = ['orders', 'revenue']
            } = options;

            const matchStage = {
                $match: {
                    createdAt: {
                        $gte: new Date(startDate),
                        $lte: new Date(endDate)
                    },
                    status: { $nin: ['cancelled', 'refunded'] }
                }
            };

            let dateFormat;
            switch (groupBy) {
                case 'hour':
                    dateFormat = '%Y-%m-%d-%H';
                    break;
                case 'day':
                    dateFormat = '%Y-%m-%d';
                    break;
                case 'week':
                    dateFormat = '%Y-W%V';
                    break;
                case 'month':
                    dateFormat = '%Y-%m';
                    break;
                default:
                    dateFormat = '%Y-%m-%d';
            }

            const groupStage = {
                $group: {
                    _id: {
                        $dateToString: {
                            format: dateFormat,
                            date: '$createdAt'
                        }
                    }
                }
            };

            if (metrics.includes('orders')) {
                groupStage.$group.orderCount = { $sum: 1 };
            }
            if (metrics.includes('revenue')) {
                groupStage.$group.revenue = { $sum: '$pricing.total' };
            }
            if (metrics.includes('averageOrderValue')) {
                groupStage.$group.averageOrderValue = { $avg: '$pricing.total' };
            }
            if (metrics.includes('itemsSold')) {
                groupStage.$group.itemsSold = { 
                    $sum: { 
                        $reduce: {
                            input: '$items',
                            initialValue: 0,
                            in: { $add: ['$$value', '$$this.quantity'] }
                        }
                    }
                };
            }

            const pipeline = [
                matchStage,
                groupStage,
                { $sort: { '_id': 1 } }
            ];

            return await Order.aggregate(pipeline);
        } catch (error) {
            console.error('Error getting custom stats:', error);
            throw error;
        }
    }
}

module.exports = DashboardService;