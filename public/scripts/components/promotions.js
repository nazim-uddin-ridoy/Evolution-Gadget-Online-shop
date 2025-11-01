class PromotionManager {
    constructor() {
        this.activePromotions = new Map();
        this.loadPromotions();
    }

    async loadPromotions() {
        try {
            const response = await fetch('/api/promotions/active');
            const promotions = await response.json();
            
            promotions.forEach(promo => {
                this.activePromotions.set(promo.code, {
                    ...promo,
                    startDate: new Date(promo.startDate),
                    endDate: new Date(promo.endDate)
                });
            });
        } catch (error) {
            console.error('Failed to load promotions:', error);
        }
    }

    // Check if a promotion is valid
    isValidPromotion(code) {
        const promotion = this.activePromotions.get(code);
        if (!promotion) return false;

        const now = new Date();
        return promotion.startDate <= now && now <= promotion.endDate;
    }

    // Calculate discount for a given order
    calculateDiscount(code, orderTotal, items) {
        const promotion = this.activePromotions.get(code);
        if (!promotion || !this.isValidPromotion(code)) return 0;

        let discount = 0;
        switch (promotion.type) {
            case 'percentage':
                discount = (orderTotal * promotion.value) / 100;
                break;

            case 'fixed':
                discount = promotion.value;
                break;

            case 'buyOneGetOne':
                // Find eligible items and apply BOGO discount
                items.forEach(item => {
                    if (promotion.eligibleProducts.includes(item.id)) {
                        const itemDiscount = Math.floor(item.quantity / 2) * item.price;
                        discount += itemDiscount;
                    }
                });
                break;

            case 'bundle':
                // Check if all bundle products are present
                const bundleProducts = new Set(promotion.bundleProducts);
                const orderProducts = new Set(items.map(item => item.id));
                if (promotion.bundleProducts.every(id => orderProducts.has(id))) {
                    discount = promotion.value;
                }
                break;
        }

        // Apply maximum discount cap if exists
        if (promotion.maxDiscount) {
            discount = Math.min(discount, promotion.maxDiscount);
        }

        return discount;
    }

    // Get active promotions for a product
    getProductPromotions(productId) {
        const productPromos = [];
        this.activePromotions.forEach(promo => {
            if (this.isValidPromotion(promo.code)) {
                if (promo.eligibleProducts?.includes(productId) ||
                    promo.bundleProducts?.includes(productId)) {
                    productPromos.push(promo);
                }
            }
        });
        return productPromos;
    }

    // Generate personalized offers based on user data
    generatePersonalizedOffers(user, orderHistory) {
        const offers = [];

        // New user offer
        if (orderHistory.length === 0) {
            offers.push({
                type: 'percentage',
                value: 10,
                code: 'WELCOME10',
                message: {
                    en: 'Welcome! Get 10% off on your first order',
                    bn: 'স্বাগতম! প্রথম অর্ডারে ১০% ছাড়'
                }
            });
        }

        // Loyalty tier based offers
        if (user.loyaltyPoints > 1000) {
            offers.push({
                type: 'percentage',
                value: 15,
                code: 'LOYAL15',
                message: {
                    en: 'Special offer for our loyal customer!',
                    bn: 'আমাদের লয়্যাল কাস্টমারদের জন্য স্পেশাল অফার!'
                }
            });
        }

        // Birthday month offer
        const userBirthMonth = new Date(user.birthDate).getMonth();
        const currentMonth = new Date().getMonth();
        if (userBirthMonth === currentMonth) {
            offers.push({
                type: 'fixed',
                value: 500,
                code: 'BIRTHDAY500',
                message: {
                    en: 'Happy Birthday! Here\'s a special gift',
                    bn: 'শুভ জন্মদিন! আপনার জন্য বিশেষ উপহার'
                }
            });
        }

        return offers;
    }

    // Handle flash sales
    startFlashSale(duration, products) {
        const saleEndTime = new Date(Date.now() + duration);
        
        products.forEach(product => {
            const discount = Math.floor(Math.random() * 30) + 20; // 20-50% discount
            this.activePromotions.set(`FLASH_${product.id}`, {
                type: 'percentage',
                value: discount,
                endDate: saleEndTime,
                eligibleProducts: [product.id],
                maxDiscount: 2000
            });
        });

        // Set timeout to end the flash sale
        setTimeout(() => {
            products.forEach(product => {
                this.activePromotions.delete(`FLASH_${product.id}`);
            });
        }, duration);
    }

    // Bundle recommendations
    recommendBundles(cart) {
        const bundles = [];
        const cartProductIds = new Set(cart.items.map(item => item.id));

        this.activePromotions.forEach(promo => {
            if (promo.type === 'bundle') {
                const missingProducts = promo.bundleProducts.filter(id => !cartProductIds.has(id));
                if (missingProducts.length > 0 && missingProducts.length < promo.bundleProducts.length) {
                    bundles.push({
                        promotion: promo,
                        missingProducts
                    });
                }
            }
        });

        return bundles;
    }
}

export default PromotionManager;