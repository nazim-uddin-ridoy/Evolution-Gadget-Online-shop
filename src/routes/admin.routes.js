const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middlewares/auth.middleware');
const uploadMiddleware = require('../middlewares/upload.middleware');

// Import controllers
const { 
    login, 
    logout, 
    getProfile, 
    updateProfile,
    getDashboardStats,
    getSalesAnalytics,
    getTopProducts,
    getDemographics,
    getRecentActivity,
    getRevenueStats,
    getAllCustomers,
    getCustomer,
    updateCustomerStatus,
    getAllPromotions,
    createPromotion,
    updatePromotion,
    deletePromotion
} = require('../controllers/admin.controller');

const {
    getAllProducts,
    getProduct,
    createProduct,
    updateProduct,
    deleteProduct
} = require('../controllers/product.controller');

const {
    getAllCategories,
    createCategory,
    updateCategory,
    deleteCategory,
    getAllBrands,
    createBrand,
    updateBrand,
    deleteBrand
} = require('../controllers/category.controller');

const {
    getAllOrders,
    getOrder,
    updateOrderStatus,
    initiateRefund
} = require('../controllers/order.controller');

const { getSettings, updateSettings } = require('../controllers/settings.controller');
const { getSalesReport, getInventoryReport, getCustomerReport } = require('../controllers/reports.controller');

// Auth Routes (no auth middleware)
router.post('/login', login);

// Protect all routes after this middleware
router.use(protect);
router.use(authorize('admin', 'superadmin'));

// Auth & Profile Routes
router.post('/logout', logout);
router.get('/profile', getProfile);
router.put('/profile', uploadMiddleware.single('avatar'), updateProfile);

// Dashboard & Analytics Routes
router.get('/dashboard/stats', getDashboardStats);
router.get('/analytics/sales', getSalesAnalytics);
router.get('/analytics/top-products', getTopProducts);
router.get('/analytics/demographics', getDemographics);
router.get('/analytics/revenue', getRevenueStats);
router.get('/activity/recent', getRecentActivity);

// Product Management Routes
router.get('/products', getAllProducts);
router.post('/products', uploadMiddleware.array('images', 10), createProduct);
router.get('/products/:id', getProduct);
router.put('/products/:id', uploadMiddleware.array('images', 10), updateProduct);
router.delete('/products/:id', deleteProduct);

// Category Management Routes
router.get('/categories', getAllCategories);
router.post('/categories', uploadMiddleware.single('image'), createCategory);
router.put('/categories/:id', uploadMiddleware.single('image'), updateCategory);
router.delete('/categories/:id', deleteCategory);

// Brand Management Routes
router.get('/brands', getAllBrands);
router.post('/brands', uploadMiddleware.single('logo'), createBrand);
router.put('/brands/:id', uploadMiddleware.single('logo'), updateBrand);
router.delete('/brands/:id', deleteBrand);

// Order Management Routes
router.get('/orders', getAllOrders);
router.get('/orders/:id', getOrder);
router.put('/orders/:id/status', updateOrderStatus);
router.post('/orders/:id/refund', initiateRefund);

// Customer Management Routes
router.get('/customers', getAllCustomers);
router.get('/customers/:id', getCustomer);
router.put('/customers/:id/status', updateCustomerStatus);

// Promotion Management Routes
router.get('/promotions', getAllPromotions);
router.post('/promotions', uploadMiddleware.single('banner'), createPromotion);
router.put('/promotions/:id', uploadMiddleware.single('banner'), updatePromotion);
router.delete('/promotions/:id', deletePromotion);

// Settings Routes
router.get('/settings', getSettings);
router.put('/settings', updateSettings);

// Report Routes
router.get('/reports/sales', getSalesReport);
router.get('/reports/inventory', getInventoryReport);
router.get('/reports/customers', getCustomerReport);

module.exports = router;