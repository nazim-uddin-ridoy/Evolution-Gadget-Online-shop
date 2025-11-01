const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
    orderNumber: {
        type: String,
        unique: true,
        required: true
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    items: [{
        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Product',
            required: true
        },
        variant: {
            type: String
        },
        quantity: {
            type: Number,
            required: true,
            min: 1
        },
        price: {
            type: Number,
            required: true
        }
    }],
    totalAmount: {
        type: Number,
        required: true
    },
    shippingAddress: {
        fullName: String,
        phone: String,
        street: String,
        area: String,
        city: String,
        division: String,
        postalCode: String,
        specialInstructions: String
    },
    paymentMethod: {
        type: {
            type: String,
            enum: ['bKash', 'Nagad', 'Rocket', 'Card', 'PayPal', 'COD'],
            required: true
        },
        transactionId: String,
        status: {
            type: String,
            enum: ['pending', 'completed', 'failed', 'refunded'],
            default: 'pending'
        }
    },
    status: {
        type: String,
        enum: [
            'pending',
            'confirmed',
            'processing',
            'shipped',
            'delivered',
            'cancelled',
            'returned'
        ],
        default: 'pending'
    },
    statusHistory: [{
        status: String,
        timestamp: {
            type: Date,
            default: Date.now
        },
        note: String
    }],
    shipping: {
        method: {
            type: String,
            enum: ['standard', 'express', 'same-day'],
            required: true
        },
        cost: {
            type: Number,
            required: true
        },
        trackingNumber: String,
        estimatedDelivery: Date
    },
    discount: {
        code: String,
        amount: Number,
        type: {
            type: String,
            enum: ['percentage', 'fixed']
        }
    },
    loyaltyPointsEarned: {
        type: Number,
        default: 0
    },
    invoice: {
        number: String,
        url: String,
        generatedAt: Date
    },
    notes: {
        customer: String,
        admin: String
    },
    returnsAndRefunds: [{
        type: {
            type: String,
            enum: ['return', 'refund']
        },
        reason: String,
        status: {
            type: String,
            enum: ['requested', 'approved', 'rejected', 'completed']
        },
        amount: Number,
        processedAt: Date
    }]
}, {
    timestamps: true
});

// Generate order number
orderSchema.pre('save', async function(next) {
    if (this.isNew) {
        const date = new Date();
        const year = date.getFullYear().toString().substr(-2);
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        const count = await mongoose.model('Order').countDocuments();
        this.orderNumber = `TP${year}${month}${(count + 1).toString().padStart(4, '0')}`;
    }
    next();
});

// Method to update order status
orderSchema.methods.updateStatus = async function(newStatus, note) {
    this.status = newStatus;
    this.statusHistory.push({
        status: newStatus,
        note: note
    });
    
    // If order is delivered, calculate and add loyalty points
    if (newStatus === 'delivered') {
        this.loyaltyPointsEarned = Math.floor(this.totalAmount / 100); // 1 point per 100 BDT
        const user = await mongoose.model('User').findById(this.user);
        if (user) {
            await user.addLoyaltyPoints(this.loyaltyPointsEarned);
        }
    }
    
    await this.save();
    return this;
};

const Order = mongoose.model('Order', orderSchema);

module.exports = Order;