const { User } = require('../models');
const ApiError = require('../utils/ApiError');

const trim = (value) => (typeof value === 'string' ? value.trim() : '');

const optionalString = (value, maxLen) => {
    const s = trim(value);
    if (!s) return null;
    return s.slice(0, maxLen);
};

const normalizeEmail = (email) => trim(email).toLowerCase();

const ROLES = new Set(['admin', 'user']);

/**
 * Create a user. Only whitelisted attributes are persisted; privileged fields
 * (role, companyId, isActive) can never come from a request body.
 * @param {Object} userBody
 * @param {Object} [options]
 * @param {'admin'|'user'} [options.role] Role assigned by trusted server-side callers
 * @returns {Promise<User>}
 */
const createUser = async (userBody, { role } = {}) => {
    const email = normalizeEmail(userBody.email);
    const username = trim(userBody.username);
    const password = userBody.password != null ? String(userBody.password) : '';
    if (!email) {
        throw new ApiError(400, 'Email is required');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new ApiError(400, 'Invalid email');
    }
    if (!username) {
        throw new ApiError(400, 'Username is required');
    }
    if (password.length < 8 || password.length > 100) {
        throw new ApiError(400, 'Password must be between 8 and 100 characters');
    }
    if (role !== undefined && !ROLES.has(role)) {
        throw new ApiError(400, 'Invalid role');
    }
    if (await User.findOne({ where: { email } })) {
        throw new ApiError(400, 'Email already taken');
    }
    if (await User.findOne({ where: { username } })) {
        throw new ApiError(400, 'Username already taken');
    }
    return User.create({
        email,
        username,
        password,
        firstName: optionalString(userBody.firstName, 64),
        lastName: optionalString(userBody.lastName, 64),
        phone: optionalString(userBody.phone, 32),
        ...(role !== undefined ? { role } : {}),
    });
};

/**
 * Get user by email
 * @param {string} email
 * @returns {Promise<User>}
 */
const getUserByEmail = async (email) => {
    return User.findOne({ where: { email: normalizeEmail(email) } });
};

/**
 * Login with username/email and password
 * @param {string} email
 * @param {string} password
 * @returns {Promise<User>}
 */
const loginUserWithEmailAndPassword = async (email, password) => {
    const user = await getUserByEmail(email);
    if (!user || !(await user.isPasswordMatch(password))) {
        throw new ApiError(401, 'Incorrect email or password');
    }
    return user;
};

/** Update the authenticated user's profile (and optionally password). */
const updateMyProfile = async (user, body) => {
    const updates = {};

    if (body.firstName !== undefined) {
        updates.firstName = optionalString(body.firstName, 64);
    }
    if (body.lastName !== undefined) {
        updates.lastName = optionalString(body.lastName, 64);
    }
    if (body.phone !== undefined) {
        updates.phone = optionalString(body.phone, 32);
    }
    if (body.sipExtension !== undefined) {
        updates.sipExtension = optionalString(body.sipExtension, 32);
    }

    if (body.email !== undefined) {
        const nextEmail = normalizeEmail(body.email);
        if (!nextEmail) {
            throw new ApiError(400, 'Email is required');
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)) {
            throw new ApiError(400, 'Invalid email');
        }
        if (nextEmail !== String(user.email || '').toLowerCase()) {
            const taken = await User.findOne({ where: { email: nextEmail } });
            if (taken) {
                throw new ApiError(400, 'Email already in use');
            }
            updates.email = nextEmail;
        }
    }

    if (body.username !== undefined) {
        const nextUsername = trim(body.username);
        if (!nextUsername) {
            throw new ApiError(400, 'Username is required');
        }
        if (nextUsername !== user.username) {
            const taken = await User.findOne({ where: { username: nextUsername } });
            if (taken) {
                throw new ApiError(400, 'Username already taken');
            }
            updates.username = nextUsername;
        }
    }

    if (body.profileImageUrl !== undefined) {
        const url = trim(body.profileImageUrl);
        if (url && !/^(https?:\/\/|\/)/i.test(url)) {
            throw new ApiError(400, 'Invalid profile image URL');
        }
        updates.profileImageUrl = url ? url.slice(0, 2048) : null;
    }

    const newPassword = body.newPassword != null ? String(body.newPassword) : '';
    const currentPassword = body.currentPassword != null ? String(body.currentPassword) : '';
    if (newPassword) {
        if (newPassword.length < 8 || newPassword.length > 100) {
            throw new ApiError(400, 'New password must be between 8 and 100 characters');
        }
        if (!currentPassword) {
            throw new ApiError(400, 'Current password is required to change the password');
        }
        if (!(await user.isPasswordMatch(currentPassword))) {
            throw new ApiError(400, 'Current password is incorrect');
        }
        updates.password = newPassword;
    }

    if (Object.keys(updates).length === 0) {
        return user;
    }

    Object.assign(user, updates);
    await user.save();
    return user;
};

module.exports = {
    createUser,
    getUserByEmail,
    loginUserWithEmailAndPassword,
    updateMyProfile,
};
