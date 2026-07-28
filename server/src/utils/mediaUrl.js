const config = require('../config/config');

/**
 * Returns the absolute URL for a media file.
 * Automatically appends the correct port if the Host header is missing it (e.g. when behind some reverse proxies).
 * 
 * @param {Object} req - Express request object
 * @param {string} filePath - Relative file path or absolute URL
 * @returns {string|null} - Absolute URL
 */
const getMediaUrl = (req, filePath) => {
    if (!filePath) return null;
    if (filePath.startsWith('http://') || filePath.startsWith('https://')) {
        return filePath;
    }
    
    const normalizedPath = filePath.startsWith('/') ? filePath : `/${filePath}`;
    const protocol = req && req.protocol ? req.protocol : 'http';
    const host = req && typeof req.get === 'function' ? (req.get('host') || 'localhost') : 'localhost';
    const port = config.get('port');
    
    let finalHost = host;
    // If Host header has no port, append the configured app port (unless it is default HTTP/S ports)
    if (!host.includes(':') && port && port !== 80 && port !== 443) {
        finalHost = `${host}:${port}`;
    }
    
    return `${protocol}://${finalHost}${normalizedPath}`;
};

/**
 * Rewrites media fields on a record in place, working for both Sequelize
 * instances (via setDataValue) and plain objects.
 *
 * @param {Object} req - Express request object
 * @param {Object} record - Sequelize instance or plain object (nullish is ignored)
 * @param {string[]} fields - Field names holding relative media paths
 * @returns {Object} the same record
 */
const applyMediaUrls = (req, record, fields) => {
    if (!record) return record;
    fields.forEach((field) => {
        if (record[field] === undefined) return;
        const url = getMediaUrl(req, record[field]);
        if (typeof record.setDataValue === 'function') {
            record.setDataValue(field, url);
        } else {
            record[field] = url;
        }
    });
    return record;
};

/** `applyMediaUrls` over a list of records. */
const applyMediaUrlsToAll = (req, records, fields) => {
    (records || []).forEach((record) => applyMediaUrls(req, record, fields));
    return records;
};

module.exports = {
    getMediaUrl,
    applyMediaUrls,
    applyMediaUrlsToAll,
};
