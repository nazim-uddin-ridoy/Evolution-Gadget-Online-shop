const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
    name: {
        en: {
            type: String,
            required: true
        },
        bn: {
            type: String,
            required: true
        }
    },
    slug: {
        type: String,
        unique: true
    },
    description: {
        en: {
            type: String,
            required: true
        },
        bn: {
            type: String,
            required: true
        }
    },
    category: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Category',
        required: true
    },
    brand: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Brand',
        required: true
    },
    price: {
        regular: {
            type: Number,
            required: true
        },
        sale: {
            type: Number
        },
        saleEnds: Date
    },
    stock: {
        type: Number,
        required: true,
        min: 0
    },
    images: [{
        url: String,
        alt: String,
        isPrimary: Boolean
    }],
    specifications: [{
        name: {
            en: String,
            bn: String
        },
        value: {
            en: String,
            bn: String
        }
    }],
    features: [{
        en: String,
        bn: String
    }],
    ratings: {
        average: {
            type: Number,
            default: 0
        },
        count: {
            type: Number,
            default: 0
        }
    },
    reviews: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        rating: {
            type: Number,
            required: true,
            min: 1,
            max: 5
        },
        comment: {
            en: String,
            bn: String
        },
        images: [String],
        createdAt: {
            type: Date,
            default: Date.now
        },
        verified: {
            type: Boolean,
            default: false
        }
    }],
    tags: [{
        en: String,
        bn: String
    }],
    warranty: {
        duration: Number, // in months
        type: {
            en: String,
            bn: String
        },
        coverage: {
            en: String,
            bn: String
        }
    },
    status: {
        type: String,
        enum: ['active', 'inactive', 'coming-soon', 'out-of-stock'],
        default: 'active'
    },
    seo: {
        metaTitle: {
            en: String,
            bn: String
        },
        metaDescription: {
            en: String,
            bn: String
        },
        keywords: [{
            en: String,
            bn: String
        }]
    },
    variantType: {
        type: String,
        enum: ['color', 'size', 'capacity', 'none'],
        default: 'none'
    },
    variants: [{
        name: {
            en: String,
            bn: String
        },
        sku: String,
        price: Number,
        stock: Number,
        images: [String]
    }],
    relatedProducts: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product'
    }],
    views: {
        type: Number,
        default: 0
    },
    purchaseCount: {
        type: Number,
        default: 0
    },
    featured: {
        type: Boolean,
        default: false
    }
}, {
    timestamps: true
});

// Index for search
productSchema.index({
    'name.en': 'text',
    'name.bn': 'text',
    'description.en': 'text',
    'description.bn': 'text',
    'tags.en': 'text',
    'tags.bn': 'text'
});

// Pre-save hook to generate slug
productSchema.pre('save', function(next) {
    if (!this.isModified('name.en')) return next();
    this.slug = this.name.en
        .toLowerCase()
        .replace(/[^a-zA-Z0-9]/g, '-')
        .replace(/-+/g, '-');
    next();
});

// Method to update stock
productSchema.methods.updateStock = async function(quantity) {
    this.stock -= quantity;
    if (this.stock < 0) throw new Error('Insufficient stock');
    await this.save();
};

// Method to add review
productSchema.methods.addReview = async function(review) {
    this.reviews.push(review);
    const totalRatings = this.reviews.reduce((sum, r) => sum + r.rating, 0);
    this.ratings.average = totalRatings / this.reviews.length;
    this.ratings.count = this.reviews.length;
    await this.save();
};

const Product = mongoose.model('Product', productSchema);

module.exports = Product;