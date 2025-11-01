const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema({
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
    image: String,
    parent: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Category'
    },
    isActive: {
        type: Boolean,
        default: true
    }
}, { timestamps: true });

module.exports = mongoose.model('Category', categorySchema);