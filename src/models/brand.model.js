const mongoose = require('mongoose');

const brandSchema = new mongoose.Schema({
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
        unique: true,
        required: true
    },
    description: {
        en: String,
        bn: String
    },
    logo: String,
    website: String,
    isActive: {
        type: Boolean,
        default: true
    }
}, { timestamps: true });

module.exports = mongoose.model('Brand', brandSchema);