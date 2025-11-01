const express = require('express');
const router = express.Router();
const { protect } = require('../middlewares/auth.middleware');
const DashboardService = require('../services/dashboard.service');

// Get dynamic dashboard widgets
router.get('/widgets', protect, async (req, res) => {
    try {
        const widgets = await DashboardService.getDashboardWidgets(req.user);
        res.json({
            status: 'success',
            data: widgets
        });
    } catch (error) {
        res.status(500).json({
            status: 'error',
            message: error.message
        });
    }
});

// Update widget preferences
router.post('/widgets/preferences', protect, async (req, res) => {
    try {
        const preferences = await DashboardService.updateWidgetPreferences(req.user.id, req.body);
        res.json({
            status: 'success',
            data: preferences
        });
    } catch (error) {
        res.status(500).json({
            status: 'error',
            message: error.message
        });
    }
});

// Get real-time analytics
router.get('/analytics/realtime', protect, async (req, res) => {
    try {
        const analytics = await DashboardService.getRealtimeAnalytics();
        res.json({
            status: 'success',
            data: analytics
        });
    } catch (error) {
        res.status(500).json({
            status: 'error',
            message: error.message
        });
    }
});

// Get custom date range analytics
router.post('/analytics/custom', protect, async (req, res) => {
    try {
        const { startDate, endDate, metrics } = req.body;
        const analytics = await DashboardService.getCustomAnalytics(startDate, endDate, metrics);
        res.json({
            status: 'success',
            data: analytics
        });
    } catch (error) {
        res.status(500).json({
            status: 'error',
            message: error.message
        });
    }
});

module.exports = router;