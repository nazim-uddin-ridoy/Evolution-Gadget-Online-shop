const express = require('express');
const router = express.Router();
const { protect } = require('../middlewares/auth.middleware');
const {
    register,
    login,
    getMe,
    updateProfile,
    changePassword
} = require('../controllers/auth.controller');

// Public routes
router.post('/register', register);
router.post('/login', login);

// Protected routes
router.get('/me', protect, getMe);
router.put('/updateprofile', protect, updateProfile);
router.put('/changepassword', protect, changePassword);

module.exports = router;