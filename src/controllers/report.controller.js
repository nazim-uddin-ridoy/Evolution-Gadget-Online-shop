// Settings & Reports
exports.getSettings = async (req, res) => {
    try {
        res.status(200).json({ message: 'Settings retrieved successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.updateSettings = async (req, res) => {
    try {
        res.status(200).json({ message: 'Settings updated successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getSalesReport = async (req, res) => {
    try {
        const { startDate, endDate } = req.query;
        const query = {};
        
        if (startDate && endDate) {
            query.createdAt = {
                $gte: new Date(startDate),
                $lte: new Date(endDate)
            };
        }

        const sales = await Order.find(query)
            .populate('user', 'name email')
            .populate('items.product', 'name price');

        res.status(200).json(sales);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getInventoryReport = async (req, res) => {
    try {
        const inventory = await Product.find()
            .select('name category price stock')
            .populate('category', 'name');

        res.status(200).json(inventory);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getCustomerReport = async (req, res) => {
    try {
        const customers = await Order.aggregate([
            {
                $group: {
                    _id: "$user",
                    totalOrders: { $sum: 1 },
                    totalSpent: { $sum: "$totalAmount" }
                }
            },
            {
                $lookup: {
                    from: "users",
                    localField: "_id",
                    foreignField: "_id",
                    as: "userDetails"
                }
            },
            {
                $unwind: "$userDetails"
            }
        ]);

        res.status(200).json(customers);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getDashboardStats = async (req, res) => {
    try {
        const today = new Date();
        const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, today.getDate());

        const [
            totalOrders,
            monthlyOrders,
            totalProducts,
            lowStockProducts,
            totalCustomers,
            totalRevenue
        ] = await Promise.all([
            Order.countDocuments(),
            Order.countDocuments({ createdAt: { $gte: lastMonth } }),
            Product.countDocuments(),
            Product.countDocuments({ stock: { $lt: 10 } }),
            User.countDocuments({ role: 'customer' }),
            Order.aggregate([
                { $match: { status: 'completed' } },
                { $group: { _id: null, total: { $sum: "$totalAmount" } } }
            ])
        ]);

        res.status(200).json({
            totalOrders,
            monthlyOrders,
            totalProducts,
            lowStockProducts,
            totalCustomers,
            totalRevenue: totalRevenue[0]?.total || 0
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getRevenueStats = async (req, res) => {
    try {
        const today = new Date();
        const lastYear = new Date(today.getFullYear() - 1, today.getMonth(), today.getDate());

        const revenue = await Order.aggregate([
            {
                $match: {
                    createdAt: { $gte: lastYear },
                    status: 'completed'
                }
            },
            {
                $group: {
                    _id: {
                        year: { $year: "$createdAt" },
                        month: { $month: "$createdAt" }
                    },
                    revenue: { $sum: "$totalAmount" }
                }
            },
            {
                $sort: { "_id.year": 1, "_id.month": 1 }
            }
        ]);

        res.status(200).json(revenue);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};