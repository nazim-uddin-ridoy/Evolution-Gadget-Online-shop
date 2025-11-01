const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
const fs = require('fs');
const { promisify } = require('util');
const { mkdirp } = require('mkdirp');

// Ensure upload directories exist
const ensureDirectories = async () => {
    const directories = [
        'tmp/uploads',
        'public/uploads/products',
        'public/uploads/categories',
        'public/uploads/brands',
        'public/uploads/users',
        'public/uploads/banners'
    ];

    for (const dir of directories) {
        await mkdirp(dir);
    }
};

// Create upload directories on startup
ensureDirectories().catch(console.error);

// Configure multer storage with dynamic destinations
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        // Determine upload directory based on file type or route
        let uploadDir = 'tmp/uploads';
        
        if (req.path.includes('/products')) {
            uploadDir = 'public/uploads/products';
        } else if (req.path.includes('/categories')) {
            uploadDir = 'public/uploads/categories';
        } else if (req.path.includes('/brands')) {
            uploadDir = 'public/uploads/brands';
        } else if (req.path.includes('/users')) {
            uploadDir = 'public/uploads/users';
        } else if (req.path.includes('/banners')) {
            uploadDir = 'public/uploads/banners';
        }

        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        // Generate unique filename with original extension
        const uniqueSuffix = crypto.randomBytes(8).toString('hex');
        const ext = path.extname(file.originalname).toLowerCase();
        const sanitizedName = file.originalname
            .replace(/[^a-zA-Z0-9]/g, '-') // Replace non-alphanumeric with dash
            .replace(/-+/g, '-') // Replace multiple dashes with single dash
            .toLowerCase();
            
        cb(null, `${uniqueSuffix}-${sanitizedName}`);
    }
});

// Enhanced file filter with more mime types
const fileFilter = (req, file, cb) => {
    const allowedTypes = {
        // Images
        'image/jpeg': '.jpg',
        'image/jpg': '.jpg',
        'image/png': '.png',
        'image/webp': '.webp',
        'image/gif': '.gif',
        'image/svg+xml': '.svg',
        
        // Documents (if needed)
        'application/pdf': '.pdf',
        'application/msword': '.doc',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
        'application/vnd.ms-excel': '.xls',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': '.xlsx'
    };

    // Check if mime type is allowed
    if (allowedTypes[file.mimetype]) {
        // Ensure file extension matches mime type
        const ext = path.extname(file.originalname).toLowerCase();
        if (ext === allowedTypes[file.mimetype]) {
            cb(null, true);
        } else {
            cb(new Error('File extension does not match its content type.'), false);
        }
    } else {
        cb(new Error('Invalid file type. Only images and documents are allowed.'), false);
    }
};

// Size limits for different file types
const getFileSizeLimit = (req) => {
    if (req.path.includes('/products') || req.path.includes('/banners')) {
        return 5 * 1024 * 1024; // 5MB for product images and banners
    } else if (req.path.includes('/documents')) {
        return 10 * 1024 * 1024; // 10MB for documents
    }
    return 2 * 1024 * 1024; // 2MB default
};

// Configure multer with enhanced settings
const createUploader = (req) => {
    return multer({
        storage,
        limits: {
            fileSize: getFileSizeLimit(req),
            files: 10 // Maximum 10 files per request
        },
        fileFilter
    });
};

// Error handler middleware
const handleUploadError = (err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({
                status: 'error',
                message: `File is too large. Maximum size is ${Math.round(getFileSizeLimit(req) / (1024 * 1024))}MB.`
            });
        }
        if (err.code === 'LIMIT_FILE_COUNT') {
            return res.status(400).json({
                status: 'error',
                message: 'Too many files. Maximum is 10 files per upload.'
            });
        }
        return res.status(400).json({
            status: 'error',
            message: 'File upload error: ' + err.message
        });
    }
    
    if (err) {
        return res.status(400).json({
            status: 'error',
            message: err.message
        });
    }
    
    next();
};

// Cleanup middleware to remove temporary files
const cleanupFiles = async (req, res, next) => {
    if (!req.files) return next();

    res.on('finish', async () => {
        const files = Array.isArray(req.files) ? req.files : [req.files];
        for (const file of files) {
            try {
                await promisify(fs.unlink)(file.path);
            } catch (error) {
                console.error(`Error cleaning up file ${file.path}:`, error);
            }
        }
    });

    next();
};

// Export configured middleware functions
module.exports = {
    single: (fieldName) => [
        (req, res, next) => createUploader(req).single(fieldName)(req, res, next),
        handleUploadError,
        cleanupFiles
    ],
    array: (fieldName, maxCount) => [
        (req, res, next) => createUploader(req).array(fieldName, maxCount)(req, res, next),
        handleUploadError,
        cleanupFiles
    ],
    fields: (fields) => [
        (req, res, next) => createUploader(req).fields(fields)(req, res, next),
        handleUploadError,
        cleanupFiles
    ]
};