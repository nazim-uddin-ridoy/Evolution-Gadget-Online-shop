const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middlewares/auth.middleware');
const upload = require('../middlewares/upload.middleware');
const {
    createProduct,
    updateProduct,
    deleteProductImage,
    deleteProduct,
    getProducts,
    getProduct,
    updateStock,
    addReview
} = require('../controllers/product.controller');

// Public routes
router.get('/', getProducts);
router.get('/:identifier', getProduct);

// Protected routes
router.post('/reviews/:id', protect, addReview);

// Admin routes
router.use(protect, authorize('admin', 'superadmin'));
router.post('/', upload.array('images', 10), createProduct);
router.put('/:id', upload.array('images', 10), updateProduct);
router.delete('/:id/images/:imageId', deleteProductImage);
router.delete('/:id', deleteProduct);
router.patch('/:id/stock', updateStock);

module.exports = router;