require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { generateFakeCustomer } = require('../config/seed.config');
const User = require('../models/user.model');
const Product = require('../models/product.model');
const Order = require('../models/order.model');
const Category = require('../models/category.model');
const Brand = require('../models/brand.model');

const seedDatabase = async () => {
    try {
        // Connect to MongoDB
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/techpulse-bd');
        console.log('Connected to MongoDB');

        // Clear existing data
        await Promise.all([
            User.deleteMany({}),
            Product.deleteMany({}),
            Order.deleteMany({}),
            Category.deleteMany({}),
            Brand.deleteMany({})
        ]);

        // Create admin user
        const adminPassword = await bcrypt.hash('admin123', 10);
        const admin = await User.create({
            name: 'Admin User',
            email: 'admin@techpulsebd.com',
            phone: '01711111111',
            password: 'admin123',
            role: 'admin',
            isVerified: true
        });

        // Create sample customers
        const customers = [];
        for (let i = 0; i < 20; i++) {
            const customerData = generateFakeCustomer();
            const password = await bcrypt.hash('customer123', 10);
            const customer = await User.create({
                ...customerData,
                password,
                isVerified: true
            });
            customers.push(customer);
        }

        // Create categories
        const categories = await Category.create([
            {
                name: {
                    en: 'Audio',
                    bn: 'অডিও'
                },
                slug: 'audio',
                description: {
                    en: 'Headphones, earbuds, and speakers',
                    bn: 'হেডফোন, ইয়ারবাড এবং স্পিকার'
                }
            },
            {
                name: {
                    en: 'TV & Display',
                    bn: 'টিভি এবং ডিসপ্লে'
                },
                slug: 'tv-display',
                description: {
                    en: 'Television sets and display devices',
                    bn: 'টেলিভিশন সেট এবং ডিসপ্লে ডিভাইস'
                }
            }
        ]);

        // Create brands
        const brands = await Brand.create([
            {
                name: {
                    en: 'Apple',
                    bn: 'অ্যাপল'
                },
                slug: 'apple',
                website: 'https://www.apple.com'
            },
            {
                name: {
                    en: 'Samsung',
                    bn: 'স্যামসাং'
                },
                slug: 'samsung',
                website: 'https://www.samsung.com'
            }
        ]);

        // Create sample products
        const products = await Product.create([
            {
                name: {
                    en: 'Apple AirPods Pro (2nd Generation)',
                    bn: 'অ্যাপল এয়ারপডস প্রো (২য় জেনারেশন)'
                },
                category: categories[0]._id, // Audio category
                brand: brands[0]._id, // Apple brand
                description: {
                    en: 'Next-level Active Noise Cancellation and Adaptive Transparency',
                    bn: 'নেক্সট-লেভেল অ্যাক্টিভ নয়েজ ক্যানসেলেশন এবং অ্যাডাপ্টিভ ট্রান্সপারেন্সি'
                },
                price: {
                    regular: 24990,
                    sale: 22990
                },
                stock: 50,
                status: 'active'
            },
            {
                name: {
                    en: 'Samsung 65" QLED 4K Smart TV',
                    bn: 'স্যামসাং ৬৫" কিউএলইডি ৪কে স্মার্ট টিভি'
                },
                category: categories[1]._id, // TV & Display category
                brand: brands[1]._id, // Samsung brand
                description: {
                    en: 'Quantum HDR 24X and AI-powered 4K upscaling',
                    bn: 'কোয়ান্টাম এইচডিআর ২৪এক্স এবং এআই-পাওয়ার্ড ৪কে আপস্কেলিং'
                },
                price: {
                    regular: 159990,
                    sale: 149990
                },
                stock: 10,
                status: 'active'
            }
        ]);

        // Create sample orders
        const orders = [];
        // Function to generate unique order number
        const generateOrderNumber = () => {
            const timestamp = Date.now().toString();
            const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
            return `ORD${timestamp.slice(-6)}${random}`;
        };

        for (const customer of customers) {
            const randomProduct = products[Math.floor(Math.random() * products.length)];
            const order = await Order.create({
                orderNumber: generateOrderNumber(),
                user: customer._id,
                items: [{
                    product: randomProduct._id,
                    quantity: Math.floor(Math.random() * 3) + 1,
                    price: randomProduct.price.regular
                }],
                totalAmount: randomProduct.price.regular,
                shippingAddress: customer.address,
                paymentMethod: {
                    type: 'bKash',
                    status: 'completed'
                },
                status: 'delivered',
                shipping: {
                    method: 'standard',
                    cost: 100
                }
            });
            orders.push(order);
        }

        console.log('Database seeded successfully!');
        console.log(`Created:
- 1 Admin user
- ${customers.length} Customers
- ${products.length} Products
- ${orders.length} Orders
- ${categories.length} Categories
- ${brands.length} Brands`);

        process.exit(0);
    } catch (error) {
        console.error('Error seeding database:', error);
        process.exit(1);
    }
};

seedDatabase();