const express = require('express');
const authController = require('../controllers/authController');
const { authenticate } = require('../middleware/authMiddleware');
const profileAvatarUpload = require('../middleware/profileAvatarUpload');
const { authLimiter, passwordResetLimiter } = require('../middleware/rateLimiters');

const router = express.Router();

router.post('/bootstrap-first-admin', authLimiter, authController.bootstrapFirstAdmin);
router.post('/register', authLimiter, authController.register);
router.post('/login', authLimiter, authController.login);
router.post('/forgot-password', passwordResetLimiter, authController.forgotPassword);
router.post('/verify-reset-otp', passwordResetLimiter, authController.verifyResetOtp);
router.post('/reset-password', passwordResetLimiter, authController.resetPassword);
router.post('/refresh-tokens', authLimiter, authController.refreshTokens);
router.get('/me', authenticate, authController.getMe);
router.patch('/me', authenticate, authController.updateMe);
router.post('/me/avatar', authenticate, profileAvatarUpload.single('file'), authController.uploadAvatar);
router.post('/logout', authenticate, authController.logout);
router.post('/logout-all', authenticate, authController.logoutAll);
router.get('/sessions', authenticate, authController.listMySessions);
router.delete('/sessions/:sid', authenticate, authController.revokeMySession);

module.exports = router;
