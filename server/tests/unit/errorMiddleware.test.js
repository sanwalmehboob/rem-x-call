const { MulterError } = require('multer');
const { TokenExpiredError } = require('jsonwebtoken');
const { UniqueConstraintError, ValidationError, ValidationErrorItem } = require('sequelize');

const { errorConverter, errorHandler, notFoundHandler } = require('../../src/middleware/errorMiddleware');
const ApiError = require('../../src/utils/ApiError');
const logger = require('../../src/utils/logger');

const buildRes = () => {
    const res = {
        locals: {},
        headersSent: false,
        statusCode: null,
        body: null,
    };
    res.status = jest.fn((code) => {
        res.statusCode = code;
        return res;
    });
    res.json = jest.fn((payload) => {
        res.body = payload;
        return res;
    });
    return res;
};

const buildReq = (overrides = {}) => ({
    method: 'GET',
    originalUrl: '/v1/things',
    ...overrides,
});

const convert = (err) => {
    const next = jest.fn();
    errorConverter(err, buildReq(), buildRes(), next);
    return next.mock.calls[0][0];
};

describe('errorConverter', () => {
    it('passes ApiError instances through untouched', () => {
        const original = new ApiError(403, 'Forbidden');
        expect(convert(original)).toBe(original);
    });

    it('keeps the message of a plain Error and defaults to 500', () => {
        const converted = convert(new Error('boom'));
        expect(converted).toBeInstanceOf(ApiError);
        expect(converted.statusCode).toBe(500);
        expect(converted.message).toBe('boom');
        expect(converted.isOperational).toBe(false);
    });

    it('honours a status carried by framework errors such as body-parser', () => {
        const err = new Error('Unexpected token in JSON');
        err.status = 400;
        const converted = convert(err);
        expect(converted.statusCode).toBe(400);
        expect(converted.isOperational).toBe(true);
    });

    it('wraps non-Error throws without losing the message', () => {
        expect(convert('something odd')).toMatchObject({ statusCode: 500, message: 'something odd' });
    });

    it('maps oversized uploads to 413', () => {
        expect(convert(new MulterError('LIMIT_FILE_SIZE'))).toMatchObject({ statusCode: 413 });
    });

    it('maps expired tokens to 401', () => {
        expect(convert(new TokenExpiredError('jwt expired', new Date()))).toMatchObject({ statusCode: 401 });
    });

    it('maps sequelize validation errors to 400 with field messages', () => {
        const err = new ValidationError('invalid', [new ValidationErrorItem('email must be valid', 'Validation error', 'email')]);
        expect(convert(err)).toMatchObject({ statusCode: 400, message: 'email must be valid' });
    });

    it('maps unique constraint violations to 409', () => {
        const err = new UniqueConstraintError({ errors: [{ path: 'email', message: 'must be unique' }] });
        expect(convert(err)).toMatchObject({ statusCode: 409, message: 'email already exists' });
    });
});

describe('notFoundHandler', () => {
    it('forwards a 404 ApiError describing the route', () => {
        const next = jest.fn();
        notFoundHandler(buildReq({ method: 'POST', originalUrl: '/v1/nope' }), buildRes(), next);
        expect(next.mock.calls[0][0]).toMatchObject({ statusCode: 404 });
        expect(next.mock.calls[0][0].message).toContain('POST /v1/nope');
    });
});

describe('errorHandler', () => {
    it('responds with the status code and message of the error', () => {
        const res = buildRes();
        errorHandler(new ApiError(422, 'Unprocessable'), buildReq(), res, jest.fn());
        expect(res.status).toHaveBeenCalledWith(422);
        expect(res.body).toMatchObject({ code: 422, message: 'Unprocessable' });
    });

    it('converts unwrapped errors so the client still gets JSON', () => {
        const res = buildRes();
        errorHandler(new Error('unexpected'), buildReq(), res, jest.fn());
        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.body.code).toBe(500);
    });

    it('logs server faults as errors and client faults as warnings', () => {
        const errorSpy = jest.spyOn(logger, 'error').mockImplementation(() => {});
        const warnSpy = jest.spyOn(logger, 'warn').mockImplementation(() => {});

        errorHandler(new ApiError(500, 'db down', false), buildReq(), buildRes(), jest.fn());
        expect(errorSpy).toHaveBeenCalledTimes(1);

        errorHandler(new ApiError(404, 'missing'), buildReq(), buildRes(), jest.fn());
        expect(warnSpy).toHaveBeenCalledTimes(1);

        errorSpy.mockRestore();
        warnSpy.mockRestore();
    });

    it('delegates to express when the response has already been sent', () => {
        const res = buildRes();
        res.headersSent = true;
        const next = jest.fn();
        errorHandler(new ApiError(500, 'too late'), buildReq(), res, next);
        expect(next).toHaveBeenCalledTimes(1);
        expect(res.json).not.toHaveBeenCalled();
    });
});
