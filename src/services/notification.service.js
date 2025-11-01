const nodemailer = require('nodemailer');
const User = require('../models/user.model');

class NotificationService {
    constructor() {
        this.transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port: process.env.SMTP_PORT,
            secure: true,
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS
            }
        });
    }

    async sendEmail(to, subject, html, text) {
        try {
            await this.transporter.sendMail({
                from: `"TechPulse BD" <${process.env.SMTP_USER}>`,
                to,
                subject,
                html,
                text
            });
        } catch (error) {
            console.error('Email sending failed:', error);
        }
    }

    // SMS notification using local SMS gateway
    async sendSMS(phone, message) {
        try {
            // Implement your preferred SMS gateway here
            // Example using a local SMS gateway API
            const response = await fetch(process.env.SMS_GATEWAY_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    apiKey: process.env.SMS_API_KEY,
                    phone,
                    message
                })
            });
            return response.json();
        } catch (error) {
            console.error('SMS sending failed:', error);
        }
    }

    // Order confirmation notification
    async sendOrderConfirmation(order, user) {
        const emailHtml = `
            <h2>Order Confirmation - #${order.orderNumber}</h2>
            <p>Dear ${user.name},</p>
            <p>Thank you for your order! We've received your order and it's being processed.</p>
            <h3>Order Details:</h3>
            <ul>
                <li>Order Number: ${order.orderNumber}</li>
                <li>Total Amount: ৳${order.totalAmount}</li>
                <li>Payment Method: ${order.paymentMethod.type}</li>
                <li>Status: ${order.status}</li>
            </ul>
            <p>Track your order at: ${process.env.SITE_URL}/orders/${order.orderNumber}</p>
        `;

        const smsText = `TechPulse BD: Your order #${order.orderNumber} for ৳${order.totalAmount} has been confirmed. Track at: ${process.env.SITE_URL}/orders/${order.orderNumber}`;

        await Promise.all([
            this.sendEmail(user.email, 'Order Confirmation', emailHtml),
            this.sendSMS(user.phone, smsText)
        ]);
    }

    // Order status update notification
    async sendOrderStatusUpdate(order, user) {
        const statusMessages = {
            processing: 'is being processed',
            shipped: 'has been shipped',
            delivered: 'has been delivered',
            cancelled: 'has been cancelled'
        };

        const emailHtml = `
            <h2>Order Status Update - #${order.orderNumber}</h2>
            <p>Dear ${user.name},</p>
            <p>Your order ${statusMessages[order.status]}.</p>
            ${order.status === 'shipped' ? `
                <p>Tracking Number: ${order.shipping.trackingNumber}</p>
                <p>Estimated Delivery: ${new Date(order.shipping.estimatedDelivery).toLocaleDateString()}</p>
            ` : ''}
            <p>View details at: ${process.env.SITE_URL}/orders/${order.orderNumber}</p>
        `;

        const smsText = `TechPulse BD: Order #${order.orderNumber} ${statusMessages[order.status]}. ${
            order.status === 'shipped' ? `Track: ${order.shipping.trackingNumber}` : ''
        }`;

        await Promise.all([
            this.sendEmail(user.email, 'Order Status Update', emailHtml),
            this.sendSMS(user.phone, smsText)
        ]);
    }

    // Low stock notification for admin
    async sendLowStockAlert(product, adminEmails) {
        const emailHtml = `
            <h2>Low Stock Alert</h2>
            <p>Product "${product.name.en}" is running low on stock.</p>
            <ul>
                <li>Current Stock: ${product.stock}</li>
                <li>SKU: ${product.sku}</li>
                <li>Category: ${product.category}</li>
            </ul>
            <p>Please replenish the stock soon.</p>
        `;

        await this.sendEmail(
            adminEmails.join(','),
            'Low Stock Alert',
            emailHtml
        );
    }

    // Price drop notification for wishlist users
    async sendPriceDropAlert(product, users) {
        const emailPromises = users.map(user => {
            const emailHtml = `
                <h2>Price Drop Alert!</h2>
                <p>Dear ${user.name},</p>
                <p>Good news! A product in your wishlist is now on sale:</p>
                <div style="margin: 20px 0;">
                    <h3>${product.name[user.preferredLanguage || 'en']}</h3>
                    <p>New Price: ৳${product.price.sale}</p>
                    <p>Regular Price: ৳${product.price.regular}</p>
                    <p>You Save: ৳${product.price.regular - product.price.sale}</p>
                </div>
                <p>Shop now at: ${process.env.SITE_URL}/products/${product.slug}</p>
            `;

            return this.sendEmail(
                user.email,
                'Price Drop Alert!',
                emailHtml
            );
        });

        await Promise.all(emailPromises);
    }

    // Order delivery reminder
    async sendDeliveryReminder(order, user) {
        const emailHtml = `
            <h2>Your Order is Out for Delivery!</h2>
            <p>Dear ${user.name},</p>
            <p>Your order #${order.orderNumber} will be delivered today.</p>
            <p>Please ensure someone is available to receive the package.</p>
            <p>Delivery Address:</p>
            <p>${order.shippingAddress.street}<br>
            ${order.shippingAddress.area}, ${order.shippingAddress.city}<br>
            ${order.shippingAddress.division}</p>
        `;

        const smsText = `TechPulse BD: Your order #${order.orderNumber} will be delivered today. Please ensure someone is available to receive the package.`;

        await Promise.all([
            this.sendEmail(user.email, 'Delivery Today!', emailHtml),
            this.sendSMS(user.phone, smsText)
        ]);
    }
}

module.exports = new NotificationService();