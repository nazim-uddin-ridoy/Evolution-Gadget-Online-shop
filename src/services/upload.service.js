const cloudinary = require('cloudinary').v2;
const { unlink } = require('fs').promises;

// Configure Cloudinary
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

/**
 * Upload a file to Cloudinary
 * @param {string} filePath - Path to the temporary file
 * @param {Object} options - Upload options (folder, transformation, etc.)
 * @returns {Promise<Object>} Cloudinary upload result
 */
exports.uploadToCloudinary = async (filePath, options = {}) => {
    try {
        const result = await cloudinary.uploader.upload(filePath, {
            use_filename: true,
            unique_filename: true,
            overwrite: false,
            ...options
        });

        // Delete the temporary file
        await unlink(filePath);

        return result;
    } catch (error) {
        // Delete the temporary file even if upload fails
        await unlink(filePath).catch(console.error);
        throw error;
    }
};

/**
 * Delete a file from Cloudinary
 * @param {string} publicId - Cloudinary public ID of the file
 * @returns {Promise<Object>} Cloudinary deletion result
 */
exports.deleteFromCloudinary = async (publicId) => {
    try {
        return await cloudinary.uploader.destroy(publicId);
    } catch (error) {
        console.error('Error deleting from Cloudinary:', error);
        throw error;
    }
};

/**
 * Upload multiple files to Cloudinary
 * @param {Array<string>} filePaths - Array of paths to temporary files
 * @param {Object} options - Upload options (folder, transformation, etc.)
 * @returns {Promise<Array<Object>>} Array of Cloudinary upload results
 */
exports.uploadMultipleToCloudinary = async (filePaths, options = {}) => {
    try {
        const uploadPromises = filePaths.map(path => 
            exports.uploadToCloudinary(path, options)
        );
        return await Promise.all(uploadPromises);
    } catch (error) {
        // Clean up any temporary files
        await Promise.all(
            filePaths.map(path => 
                unlink(path).catch(console.error)
            )
        );
        throw error;
    }
};

/**
 * Delete multiple files from Cloudinary
 * @param {Array<string>} publicIds - Array of Cloudinary public IDs
 * @returns {Promise<Array<Object>>} Array of Cloudinary deletion results
 */
exports.deleteMultipleFromCloudinary = async (publicIds) => {
    try {
        const deletePromises = publicIds.map(id => 
            exports.deleteFromCloudinary(id)
        );
        return await Promise.all(deletePromises);
    } catch (error) {
        console.error('Error deleting multiple files from Cloudinary:', error);
        throw error;
    }
};

/**
 * Get Cloudinary upload signature for client-side uploads
 * @param {Object} params - Parameters to include in the signature
 * @returns {Object} Upload signature and timestamp
 */
exports.getUploadSignature = (params = {}) => {
    const timestamp = Math.round((new Date).getTime() / 1000);
    const signature = cloudinary.utils.api_sign_request({
        timestamp,
        ...params
    }, process.env.CLOUDINARY_API_SECRET);

    return {
        signature,
        timestamp,
        cloudName: process.env.CLOUDINARY_CLOUD_NAME,
        apiKey: process.env.CLOUDINARY_API_KEY
    };
};

/**
 * Create an image URL with transformations
 * @param {string} publicId - Cloudinary public ID
 * @param {Object} options - Transformation options
 * @returns {string} Transformed image URL
 */
exports.getImageUrl = (publicId, options = {}) => {
    return cloudinary.url(publicId, {
        secure: true,
        ...options
    });
};

module.exports = exports;