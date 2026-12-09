const express = require('express');

const router = express.Router();

router.use('/health', require('./health'));
router.use('/system', require('./system'));
router.use('/auth', require('./auth'));
router.use('/categories', require('./categories'));
router.use('/products', require('./products'));
router.use('/cart', require('./cart'));
router.use('/addresses', require('./addresses'));
router.use('/orders', require('./orders'));
router.use('/branches', require('./branches'));
router.use('/inventory', require('./inventory'));
router.use('/notifications', require('./notifications'));
router.use('/coupons', require('./coupons'));
router.use('/custom-cakes', require('./customCakes'));
router.use('/reviews', require('./reviews'));
router.use('/staff', require('./staff'));
router.use('/customers', require('./customers'));
router.use('/settings', require('./settings'));
router.use('/payments', require('./payments'));
router.use('/analytics', require('./analytics'));
router.use('/pos', require('./pos'));
router.use('/expenses', require('./expenses'));
router.use('/audit-logs', require('./auditLogs'));
router.use('/wishlist', require('./wishlist'));

module.exports = router;
