const socketIO = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('../models/user.model');

let io;

exports.init = (server) => {
    io = socketIO(server, {
        cors: {
            origin: process.env.FRONTEND_URL || '*',
            methods: ['GET', 'POST'],
            credentials: true
        }
    });

    // Authenticate socket connections
    io.use(async (socket, next) => {
        try {
            const token = socket.handshake.auth.token || socket.handshake.query.token;
            if (!token) {
                return next(new Error('Authentication error'));
            }

            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const user = await User.findById(decoded.id);

            if (!user) {
                return next(new Error('User not found'));
            }

            socket.user = user;
            next();
        } catch (error) {
            next(new Error('Authentication error'));
        }
    });

    io.on('connection', (socket) => {
        console.log(`User connected: ${socket.user._id}`);

        // Join user's personal room
        socket.join(`user_${socket.user._id}`);

        // Join role-based room
        if (socket.user.role) {
            socket.join(`role_${socket.user.role}`);
        }

        // Handle client events
        socket.on('join:order', (orderId) => {
            socket.join(`order_${orderId}`);
        });

        socket.on('leave:order', (orderId) => {
            socket.leave(`order_${orderId}`);
        });

        socket.on('disconnect', () => {
            console.log(`User disconnected: ${socket.user._id}`);
        });
    });

    return io;
};

exports.getIO = () => {
    if (!io) {
        throw new Error('Socket.io not initialized');
    }
    return io;
};

// Helper functions for sending notifications
exports.sendToUser = (userId, event, data) => {
    if (io) {
        io.to(`user_${userId}`).emit(event, data);
    }
};

exports.sendToRole = (role, event, data) => {
    if (io) {
        io.to(`role_${role}`).emit(event, data);
    }
};

exports.sendToOrder = (orderId, event, data) => {
    if (io) {
        io.to(`order_${orderId}`).emit(event, data);
    }
};

exports.sendToAll = (event, data) => {
    if (io) {
        io.emit(event, data);
    }
};

exports.sendToAdmin = (event, data) => {
    if (io) {
        io.to('role_admin').emit(event, data);
    }
};

// Notification events
exports.events = {
    // Order events
    ORDER_CREATED: 'order:created',
    ORDER_UPDATED: 'order:updated',
    ORDER_STATUS_CHANGED: 'order:status_changed',
    ORDER_PAYMENT_RECEIVED: 'order:payment_received',
    ORDER_SHIPPED: 'order:shipped',
    ORDER_DELIVERED: 'order:delivered',
    ORDER_CANCELLED: 'order:cancelled',

    // Product events
    PRODUCT_CREATED: 'product:created',
    PRODUCT_UPDATED: 'product:updated',
    PRODUCT_DELETED: 'product:deleted',
    PRODUCT_LOW_STOCK: 'product:low_stock',
    PRODUCT_OUT_OF_STOCK: 'product:out_of_stock',
    PRODUCT_BACK_IN_STOCK: 'product:back_in_stock',
    PRODUCT_PRICE_CHANGED: 'product:price_changed',

    // User events
    USER_REGISTERED: 'user:registered',
    USER_UPDATED: 'user:updated',
    USER_DELETED: 'user:deleted',
    USER_LOGIN: 'user:login',
    USER_LOGOUT: 'user:logout',

    // Review events
    REVIEW_CREATED: 'review:created',
    REVIEW_UPDATED: 'review:updated',
    REVIEW_DELETED: 'review:deleted',

    // Admin events
    ADMIN_NOTIFICATION: 'admin:notification',
    SYSTEM_UPDATE: 'system:update',
    ERROR_ALERT: 'error:alert',

    // Chat events
    CHAT_MESSAGE: 'chat:message',
    CHAT_TYPING: 'chat:typing',
    CHAT_READ: 'chat:read'
};

// Socket middleware for specific rooms
exports.middleware = {
    requireAdmin: (socket, next) => {
        if (socket.user.role === 'admin') {
            next();
        } else {
            next(new Error('Unauthorized'));
        }
    },

    requireAuth: (socket, next) => {
        if (socket.user) {
            next();
        } else {
            next(new Error('Unauthorized'));
        }
    }
};