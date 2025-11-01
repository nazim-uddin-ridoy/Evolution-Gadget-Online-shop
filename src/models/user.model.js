const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true
    },
    phone: {
        type: String,
        required: true,
        unique: true,
        validate: {
            validator: function(v) {
                // Bangladeshi phone number validation (both +880 and 01 formats)
                return /^(?:\+880|01)[1-9]\d{8}$/.test(v);
            },
            message: props => `${props.value} is not a valid Bangladeshi phone number!`
        }
    },
    password: {
        type: String,
        required: true,
        minlength: 6
    },
    address: {
        street: String,
        area: String,
        city: String,
        division: {
            type: String,
            enum: ['Dhaka', 'Chittagong', 'Rajshahi', 'Khulna', 'Barisal', 'Sylhet', 'Rangpur', 'Mymensingh']
        },
        postalCode: String
    },
    role: {
        type: String,
        enum: ['user', 'admin', 'superadmin'],
        default: 'user'
    },
    loyaltyPoints: {
        type: Number,
        default: 0
    },
    preferredLanguage: {
        type: String,
        enum: ['en', 'bn'],
        default: 'bn'
    },
    wishlist: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product'
    }],
    paymentMethods: [{
        type: {
            type: String,
            enum: ['bKash', 'Nagad', 'Rocket', 'Card', 'PayPal']
        },
        number: String,
        isVerified: Boolean
    }],
    orderHistory: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Order'
    }],
    createdAt: {
        type: Date,
        default: Date.now
    },
    lastLogin: Date,
    isVerified: {
        type: Boolean,
        default: false
    },
    verificationToken: String,
    resetPasswordToken: String,
    resetPasswordExpires: Date
}, {
    timestamps: true
});

// Pre-save hook to hash password
userSchema.pre('save', async function(next) {
    if (!this.isModified('password')) return next();
    
    try {
        const salt = await bcrypt.genSalt(10);
        this.password = await bcrypt.hash(this.password, salt);
        next();
    } catch (error) {
        next(error);
    }
});

// Method to compare password
userSchema.methods.comparePassword = async function(candidatePassword) {
    return bcrypt.compare(candidatePassword, this.password);
};

// Method to add loyalty points
userSchema.methods.addLoyaltyPoints = async function(points) {
    this.loyaltyPoints += points;
    await this.save();
    return this.loyaltyPoints;
};

const User = mongoose.model('User', userSchema);

module.exports = User;