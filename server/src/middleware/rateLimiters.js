const rateLimit = require('express-rate-limit');
const config = require('../config/config');

const isTest = config.get('env') === 'test';

const buildLimiter = ({ windowMs, max, message }) =>
    rateLimit({
        windowMs,
        max,
        standardHeaders: true,
        legacyHeaders: false,
        skip: () => isTest,
        message: { code: 429, message },
    });

/** Credential endpoints (login, first-admin bootstrap): slow down brute force. */
const authLimiter = buildLimiter({
    windowMs: 15 * 60 * 1000,
    max: 20,
    message: 'Too many attempts. Please try again later.',
});

/** Password reset: OTP request/verify are guessable, so keep the budget tight. */
const passwordResetLimiter = buildLimiter({
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: 'Too many password reset attempts. Please try again later.',
});

module.exports = {
    authLimiter,
    passwordResetLimiter,
};
