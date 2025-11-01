const axios = require('axios');
const crypto = require('crypto');
const paymentConfig = require('../config/payment.config');

class PaymentService {
    // bKash Payment Integration
    async initiateBkashPayment(amount, orderId) {
        try {
            // Get bKash token first
            const tokenResponse = await axios.post(`${paymentConfig.bkash.baseURL}/checkout/token/grant`, {
                app_key: paymentConfig.bkash.appKey,
                app_secret: paymentConfig.bkash.appSecret
            });

            const token = tokenResponse.data.id_token;

            // Create payment
            const paymentResponse = await axios.post(
                `${paymentConfig.bkash.baseURL}/checkout/payment/create`,
                {
                    amount: amount,
                    currency: "BDT",
                    intent: "sale",
                    merchantInvoiceNumber: orderId
                },
                {
                    headers: {
                        Authorization: token,
                        'X-APP-Key': paymentConfig.bkash.appKey
                    }
                }
            );

            return paymentResponse.data;
        } catch (error) {
            throw new Error('bKash payment initiation failed: ' + error.message);
        }
    }

    // Nagad Payment Integration
    async initiateNagadPayment(amount, orderId) {
        try {
            const datetime = new Date().toISOString();
            const sensitiveData = {
                merchantId: paymentConfig.nagad.merchantId,
                datetime: datetime,
                orderId: orderId,
                challenge: crypto.randomBytes(20).toString('hex')
            };

            // Encrypt sensitive data
            const encryptedData = crypto.publicEncrypt(
                paymentConfig.nagad.publicKey,
                Buffer.from(JSON.stringify(sensitiveData))
            ).toString('base64');

            // Generate signature
            const signature = crypto
                .createSign('RSA-SHA256')
                .update(encryptedData)
                .sign(paymentConfig.nagad.privateKey, 'base64');

            const payload = {
                dateTime: datetime,
                sensitiveData: encryptedData,
                signature: signature,
                merchantId: paymentConfig.nagad.merchantId,
                orderId: orderId,
                amount: amount
            };

            const response = await axios.post(
                `${paymentConfig.nagad.baseURL}/check-out/initialize`,
                payload
            );

            return response.data;
        } catch (error) {
            throw new Error('Nagad payment initiation failed: ' + error.message);
        }
    }

    // Stripe Payment Integration
    async initiateStripePayment(amount, currency = 'bdt', metadata = {}) {
        const stripe = require('stripe')(paymentConfig.stripe.secretKey);
        
        try {
            const paymentIntent = await stripe.paymentIntents.create({
                amount: Math.round(amount * 100), // Convert to cents/paisa
                currency: currency,
                metadata: metadata,
                payment_method_types: ['card']
            });

            return {
                clientSecret: paymentIntent.client_secret
            };
        } catch (error) {
            throw new Error('Stripe payment initiation failed: ' + error.message);
        }
    }

    // SSLCommerz Integration
    async initiateSSLCommerzPayment(orderDetails) {
        try {
            const payload = {
                store_id: paymentConfig.sslcommerz.storeId,
                store_passwd: paymentConfig.sslcommerz.storePassword,
                total_amount: orderDetails.amount,
                currency: "BDT",
                tran_id: orderDetails.orderId,
                success_url: `${process.env.BASE_URL}/api/payments/sslcommerz/success`,
                fail_url: `${process.env.BASE_URL}/api/payments/sslcommerz/fail`,
                cancel_url: `${process.env.BASE_URL}/api/payments/sslcommerz/cancel`,
                cus_name: orderDetails.customerName,
                cus_email: orderDetails.customerEmail,
                cus_phone: orderDetails.customerPhone,
                shipping_method: "NO",
                product_name: "TechPulse Products",
                product_category: "Electronics",
                product_profile: "general"
            };

            const response = await axios.post(
                `${paymentConfig.sslcommerz.baseURL}/gwprocess/v4/api.php`,
                payload
            );

            return response.data;
        } catch (error) {
            throw new Error('SSLCommerz payment initiation failed: ' + error.message);
        }
    }

    // Verify bKash payment
    async verifyBkashPayment(paymentId) {
        try {
            const response = await axios.get(
                `${paymentConfig.bkash.baseURL}/checkout/payment/query/${paymentId}`,
                {
                    headers: {
                        Authorization: await this.getBkashToken(),
                        'X-APP-Key': paymentConfig.bkash.appKey
                    }
                }
            );

            return response.data;
        } catch (error) {
            throw new Error('bKash payment verification failed: ' + error.message);
        }
    }

    // Verify Nagad payment
    async verifyNagadPayment(paymentRefId) {
        try {
            const response = await axios.get(
                `${paymentConfig.nagad.baseURL}/verify/payment/${paymentRefId}`,
                {
                    headers: {
                        'X-KM-IP-V4': await this.getServerIP(),
                        'X-KM-Client-Type': 'PC_WEB',
                        'X-KM-Api-Version': 'v-0.2.0'
                    }
                }
            );

            return response.data;
        } catch (error) {
            throw new Error('Nagad payment verification failed: ' + error.message);
        }
    }

    // Helper method to get server IP (for Nagad)
    async getServerIP() {
        try {
            const response = await axios.get('https://api.ipify.org?format=json');
            return response.data.ip;
        } catch (error) {
            return '127.0.0.1'; // Fallback for local development
        }
    }

    // Helper method to get bKash token
    async getBkashToken() {
        try {
            const response = await axios.post(
                `${paymentConfig.bkash.baseURL}/checkout/token/grant`,
                {
                    app_key: paymentConfig.bkash.appKey,
                    app_secret: paymentConfig.bkash.appSecret
                }
            );

            return response.data.id_token;
        } catch (error) {
            throw new Error('Failed to get bKash token: ' + error.message);
        }
    }
}

module.exports = new PaymentService();