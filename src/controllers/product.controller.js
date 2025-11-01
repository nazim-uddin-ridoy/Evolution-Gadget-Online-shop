const Product = require('../models/product.model');
const { unlinkSync } = require('fs');
const path = require('path');

// @desc    Create a new product
// @route   POST /api/products
// @access  Private/Admin
exports.createProduct = async (req, res) => {
    try {
        const productData = req.body;
        
        // Handle image uploads
        if (req.files && req.files.length > 0) {
            productData.images = req.files.map(file => ({
                url: `/uploads/products/${file.filename}`,
                alt: productData.name.en,
                isPrimary: false
            }));
            // Set first image as primary
            if (productData.images.length > 0) {
                productData.images[0].isPrimary = true;
            }
        }

        // Create product
        const product = await Product.create(productData);

        res.status(201).json({
            status: 'success',
            data: { product }
        });
    } catch (error) {
        // Delete uploaded files if product creation fails
        if (req.files) {
            req.files.forEach(file => {
                unlinkSync(path.join('public', 'uploads', 'products', file.filename));
            });
        }

        res.status(400).json({
            status: 'error',
            message: error.message
        });
    }
};

// @desc    Update a product
// @route   PUT /api/products/:id
// @access  Private/Admin
exports.updateProduct = async (req, res) => {
    try {
        const productData = req.body;
        const productId = req.params.id;

        // Handle new image uploads
        if (req.files && req.files.length > 0) {
            const newImages = req.files.map(file => ({
                url: `/uploads/products/${file.filename}`,
                alt: productData.name?.en || 'Product Image',
                isPrimary: false
            }));

            // If keeping existing images, combine them
            if (productData.keepExistingImages) {
                const existingProduct = await Product.findById(productId);
                productData.images = [...existingProduct.images, ...newImages];
            } else {
                productData.images = newImages;
            }

            // Ensure one primary image
            if (productData.images.length > 0 && !productData.images.some(img => img.isPrimary)) {
                productData.images[0].isPrimary = true;
            }
        }

        // Update product
        const product = await Product.findByIdAndUpdate(
            productId,
            productData,
            { new: true, runValidators: true }
        );

        if (!product) {
            return res.status(404).json({
                status: 'error',
                message: 'Product not found'
            });
        }

        res.status(200).json({
            status: 'success',
            data: { product }
        });
    } catch (error) {
        // Delete newly uploaded files if update fails
        if (req.files) {
            req.files.forEach(file => {
                unlinkSync(path.join('public', 'uploads', 'products', file.filename));
            });
        }

        res.status(400).json({
            status: 'error',
            message: error.message
        });
    }
};

// @desc    Delete product image
// @route   DELETE /api/products/:id/images/:imageId
// @access  Private/Admin
exports.deleteProductImage = async (req, res) => {
    try {
        const { id, imageId } = req.params;
        const product = await Product.findById(id);

        if (!product) {
            return res.status(404).json({
                status: 'error',
                message: 'Product not found'
            });
        }

        const imageIndex = product.images.findIndex(img => img._id.toString() === imageId);
        if (imageIndex === -1) {
            return res.status(404).json({
                status: 'error',
                message: 'Image not found'
            });
        }

        // Delete file from storage
        const imageUrl = product.images[imageIndex].url;
        const imagePath = path.join('public', imageUrl);
        unlinkSync(imagePath);

        // Remove image from product
        product.images.splice(imageIndex, 1);
        
        // If deleted image was primary, make first remaining image primary
        if (product.images.length > 0 && !product.images.some(img => img.isPrimary)) {
            product.images[0].isPrimary = true;
        }

        await product.save();

        res.status(200).json({
            status: 'success',
            data: { product }
        });
    } catch (error) {
        res.status(400).json({
            status: 'error',
            message: error.message
        });
    }
};

// @desc    Get all products with filtering, sorting, and pagination
// @route   GET /api/products
// @access  Public
exports.getProducts = exports.getAllProducts = async (req, res) => {
    try {
        const {
            page = 1,
            limit = 10,
            sort = '-createdAt',
            category,
            brand,
            minPrice,
            maxPrice,
            inStock,
            featured,
            search,
            lang = 'en'
        } = req.query;

        // Build query
        const query = {};

        // Category and brand filters
        if (category) query.category = category;
        if (brand) query.brand = brand;

        // Price range filter
        if (minPrice || maxPrice) {
            query['price.regular'] = {};
            if (minPrice) query['price.regular'].$gte = Number(minPrice);
            if (maxPrice) query['price.regular'].$lte = Number(maxPrice);
        }

        // Stock filter
        if (inStock === 'true') query.stock = { $gt: 0 };

        // Featured filter
        if (featured === 'true') query.featured = true;

        // Search filter
        if (search) {
            query.$or = [
                { [`name.${lang}`]: { $regex: search, $options: 'i' } },
                { [`description.${lang}`]: { $regex: search, $options: 'i' } },
                { [`tags.${lang}`]: { $regex: search, $options: 'i' } }
            ];
        }

        // Execute query with pagination
        const products = await Product.find(query)
            .sort(sort)
            .skip((page - 1) * limit)
            .limit(Number(limit))
            .populate('category', `name.${lang}`)
            .populate('brand', `name.${lang}`);

        // Get total count for pagination
        const total = await Product.countDocuments(query);

        res.status(200).json({
            status: 'success',
            data: {
                products,
                pagination: {
                    page: Number(page),
                    limit: Number(limit),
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

// @desc    Get product by ID or slug
// @route   GET /api/products/:identifier
// @access  Public
exports.getProduct = async (req, res) => {
    try {
        const { identifier } = req.params;
        const { lang = 'en' } = req.query;

        const query = mongoose.Types.ObjectId.isValid(identifier)
            ? { _id: identifier }
            : { slug: identifier };

        const product = await Product.findOne(query)
            .populate('category', `name.${lang}`)
            .populate('brand', `name.${lang}`)
            .populate('reviews.user', 'name');

        if (!product) {
            return res.status(404).json({
                status: 'error',
                message: 'Product not found'
            });
        }

        // Increment view count
        product.views += 1;
        await product.save();

        res.status(200).json({
            status: 'success',
            data: { product }
        });
    } catch (error) {
        res.status(400).json({
            status: 'error',
            message: error.message
        });
    }
};

// @desc    Update product stock
// @route   PATCH /api/products/:id/stock
// @access  Private/Admin
exports.updateStock = async (req, res) => {
    try {
        const { stock } = req.body;
        
        const product = await Product.findById(req.params.id);
        if (!product) {
            return res.status(404).json({
                status: 'error',
                message: 'Product not found'
            });
        }

        product.stock = stock;
        await product.save();

        res.status(200).json({
            status: 'success',
            data: { product }
        });
    } catch (error) {
        res.status(400).json({
            status: 'error',
            message: error.message
        });
    }
};

// @desc    Add product review
// @route   POST /api/products/:id/reviews
// @access  Private
exports.addReview = async (req, res) => {
    try {
        const { rating, comment } = req.body;
        const userId = req.user.id;

        const product = await Product.findById(req.params.id);
        if (!product) {
            return res.status(404).json({
                status: 'error',
                message: 'Product not found'
            });
        }

        // Check if user already reviewed
        const existingReview = product.reviews.find(
            review => review.user.toString() === userId
        );

        if (existingReview) {
            return res.status(400).json({
                status: 'error',
                message: 'You have already reviewed this product'
            });
        }

        // Add review
        await product.addReview({
            user: userId,
            rating,
            comment,
            verified: true // If user has purchased the product
        });

        res.status(201).json({
            status: 'success',
            data: { product }
        });
    } catch (error) {
        res.status(400).json({
            status: 'error',
            message: error.message
        });
    }
};

// @desc    Delete a product (and its images)
// @route   DELETE /api/products/:id
// @access  Private/Admin
exports.deleteProduct = async (req, res) => {
    try {
        const { id } = req.params;
        const product = await Product.findById(id);

        if (!product) {
            return res.status(404).json({
                status: 'error',
                message: 'Product not found'
            });
        }

        // Delete image files if any
        if (product.images && product.images.length > 0) {
            product.images.forEach(img => {
                try {
                    const imagePath = path.join('public', img.url);
                    unlinkSync(imagePath);
                } catch (err) {
                    // log and continue - don't fail deletion because of missing file
                    console.warn('Failed to delete image file:', img.url, err.message);
                }
            });
        }

        await Product.findByIdAndDelete(id);

        res.status(200).json({
            status: 'success',
            message: 'Product deleted successfully'
        });
    } catch (error) {
        res.status(400).json({
            status: 'error',
            message: error.message
        });
    }
};