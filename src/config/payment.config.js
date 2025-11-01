const paymentConfig = {
    bkash: {
        merchantId: process.env.BKASH_MERCHANT_ID,
        appKey: process.env.BKASH_APP_KEY,
        appSecret: process.env.BKASH_APP_SECRET,
        username: process.env.BKASH_USERNAME,
        password: process.env.BKASH_PASSWORD,
        baseURL: process.env.BKASH_BASE_URL || 'https://checkout.sandbox.bka.sh/v1.2.0-beta',
    },
    nagad: {
        merchantId: process.env.NAGAD_MERCHANT_ID,
        merchantNumber: process.env.NAGAD_MERCHANT_NUMBER,
        publicKey: process.env.NAGAD_PUBLIC_KEY,
        privateKey: process.env.NAGAD_PRIVATE_KEY,
        baseURL: process.env.NAGAD_BASE_URL || 'https://sandbox.nagad.com.bd/api/dfs',
    },
    stripe: {
        secretKey: process.env.STRIPE_SECRET_KEY,
        publicKey: process.env.STRIPE_PUBLIC_KEY,
        webhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
    },
    sslcommerz: {
        storeId: process.env.SSLCOMMERZ_STORE_ID,
        storePassword: process.env.SSLCOMMERZ_STORE_PASSWORD,
        baseURL: process.env.SSLCOMMERZ_BASE_URL || 'https://sandbox.sslcommerz.com',
    }
};

module.exports = paymentConfig;