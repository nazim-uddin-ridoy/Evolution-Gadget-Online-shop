const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    title: {
        type: String,
        required: true
    },
    message: {
        type: String,
        required: true
    },
    type: {
        type: String,
        enum: [
            'ORDER_CREATED',
            'ORDER_STATUS_UPDATED',
            'PAYMENT_RECEIVED',
            'PAYMENT_FAILED',
            'PRODUCT_LOW_STOCK',
            'PRODUCT_OUT_OF_STOCK',
            'NEW_REVIEW',
            'PRICE_ALERT',
            'SYSTEM_UPDATE',
            'SECURITY_ALERT',
            'CUSTOM'
        ],
        required: true
    },
    priority: {
        type: String,
        enum: ['low', 'medium', 'high', 'urgent'],
        default: 'low'
    },
    read: {
        type: Boolean,
        default: false
    },
    readAt: Date,
    data: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    },
    link: String,
    expiresAt: Date,
    actions: [{
        label: String,
        url: String,
        type: {
            type: String,
            enum: ['link', 'button', 'api']
        },
        method: {
            type: String,
            enum: ['GET', 'POST', 'PUT', 'DELETE']
        },
        data: mongoose.Schema.Types.Mixed
    }],
    deliveryStatus: [{
        channel: {
            type: String,
            enum: ['web', 'email', 'sms', 'push']
        },
        status: {
            type: String,
            enum: ['pending', 'sent', 'delivered', 'failed']
        },
        sentAt: Date,
        deliveredAt: Date,
        error: String
    }]
}, {
    timestamps: true
});

// Indexes
notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ type: 1, read: 1 });
notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Virtuals
notificationSchema.virtual('isExpired').get(function() {
    return this.expiresAt && this.expiresAt < new Date();
});

// Methods
notificationSchema.methods.markAsRead = async function() {
    if (!this.read) {
        this.read = true;
        this.readAt = new Date();
        await this.save();
    }
    return this;
};

notificationSchema.methods.updateDeliveryStatus = async function(channel, status, error = null) {
    const delivery = this.deliveryStatus.find(d => d.channel === channel);
    if (delivery) {
        delivery.status = status;
        if (status === 'sent') delivery.sentAt = new Date();
        if (status === 'delivered') delivery.deliveredAt = new Date();
        if (error) delivery.error = error;
    } else {
        this.deliveryStatus.push({
            channel,
            status,
            sentAt: status === 'sent' ? new Date() : undefined,
            deliveredAt: status === 'delivered' ? new Date() : undefined,
            error
        });
    }
    await this.save();
    return this;
};

notificationSchema.methods.addAction = function(label, url, type = 'link', method = 'GET', data = {}) {
    this.actions.push({
        label,
        url,
        type,
        method,
        data
    });
    return this;
};

// Statics
notificationSchema.statics.getUserNotifications = async function(userId, options = {}) {
    const {
        read,
        type,
        limit = 20,
        page = 1,
        sort = '-createdAt'
    } = options;

    const query = { user: userId };
    if (typeof read === 'boolean') query.read = read;
    if (type) query.type = type;

    const [notifications, total] = await Promise.all([
        this.find(query)
            .sort(sort)
            .skip((page - 1) * limit)
            .limit(limit),
        this.countDocuments(query)
    ]);

    return {
        notifications,
        page,
        totalPages: Math.ceil(total / limit),
        total
    };
};

notificationSchema.statics.markAllAsRead = async function(userId) {
    return this.updateMany(
        { user: userId, read: false },
        {
            $set: {
                read: true,
                readAt: new Date()
            }
        }
    );
};

notificationSchema.statics.deleteOldNotifications = async function(days = 30) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    return this.deleteMany({
        createdAt: { $lt: cutoffDate },
        read: true
    });
};

const Notification = mongoose.model('Notification', notificationSchema);
module.exports = Notification;