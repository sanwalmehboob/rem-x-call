const { MulterError } = require('multer');
const { JsonWebTokenError, TokenExpiredError } = require('jsonwebtoken');
const { ValidationError, UniqueConstraintError, ForeignKeyConstraintError, DatabaseError } = require('sequelize');

const logger = require('../utils/logger');
const config = require('../config/config');
const ApiError = require('../utils/ApiError');

const MULTER_STATUS_CODES = {
    LIMIT_FILE_SIZE: 413,
    LIMIT_PART_COUNT: 400,
    LIMIT_FILE_COUNT: 400,
    LIMIT_FIELD_KEY: 400,
    LIMIT_FIELD_VALUE: 400,
    LIMIT_FIELD_COUNT: 400,
    LIMIT_UNEXPECTED_FILE: 400,
};

/**
 * Maps a thrown value onto an ApiError so the handler always has a status code,
 * a client-safe message and an isOperational flag to work with.
 */
const toApiError = (err) => {
    if (err instanceof ApiError) {
        return err;
    }

    if (err instanceof MulterError) {
        const statusCode = MULTER_STATUS_CODES[err.code] || 400;
        return new ApiError(statusCode, err.message, true, err.stack);
    }

    if (err instanceof TokenExpiredError) {
        return new ApiError(401, 'Token has expired', true, err.stack);
    }

    if (err instanceof JsonWebTokenError) {
        return new ApiError(401, 'Invalid token', true, err.stack);
    }

    if (err instanceof UniqueConstraintError) {
        const field = err.errors?.[0]?.path;
        return new ApiError(409, field ? `${field} already exists` : 'Resource already exists', true, err.stack);
    }

    if (err instanceof ValidationError) {
        const message = err.errors?.map((e) => e.message).join(', ') || 'Validation error';
        return new ApiError(400, message, true, err.stack);
    }

    if (err instanceof ForeignKeyConstraintError) {
        return new ApiError(400, 'Referenced resource does not exist', true, err.stack);
    }

    if (err instanceof DatabaseError) {
        return new ApiError(500, 'Database error', false, err.stack);
    }

    if (err instanceof Error) {
        const statusCode = Number(err.statusCode) || Number(err.status) || 500;
        const isOperational = statusCode < 500;
        return new ApiError(statusCode, err.message || 'Internal Server Error', isOperational, err.stack);
    }

    // Non-Error throws (strings, objects, undefined) lose all context unless wrapped.
    const statusCode = Number(err?.statusCode) || 500;
    const message = (typeof err === 'string' && err) || err?.message || 'Internal Server Error';
    return new ApiError(statusCode, message, false);
};

const errorConverter = (err, req, res, next) => {
    next(toApiError(err));
};

const notFoundHandler = (req, res, next) => {
    next(new ApiError(404, `Not found - ${req.method} ${req.originalUrl}`));
};

const errorHandler = (err, req, res, next) => {
    const error = toApiError(err);
    let { statusCode, message } = error;

    if (config.get('env') === 'production' && !error.isOperational) {
        statusCode = 500;
        message = 'Internal Server Error';
    }

    res.locals.errorMessage = error.message;

    const logContext = {
        method: req.method,
        url: req.originalUrl,
        statusCode: error.statusCode,
        userId: req.user?.id,
        stack: error.stack,
    };

    // Every failed request is logged in every environment: server faults as errors,
    // client faults as warnings so they stay visible without drowning the logs.
    if (error.statusCode >= 500) {
        logger.error(`${req.method} ${req.originalUrl} failed: ${error.message}`, logContext);
    } else {
        logger.warn(`${req.method} ${req.originalUrl} rejected: ${error.message}`, logContext);
    }

    if (res.headersSent) {
        // Response already streamed; delegate to Express so the socket is destroyed.
        return next(error);
    }

    res.status(statusCode).json({
        code: statusCode,
        message,
        ...(config.get('env') === 'development' && { stack: error.stack }),
    });
};

module.exports = {
    errorConverter,
    errorHandler,
    notFoundHandler,
};
