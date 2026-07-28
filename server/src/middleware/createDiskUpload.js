const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { randomUUID } = require('crypto');

/**
 * Builds a multer middleware storing files under `uploads/<subdir>` with
 * random UUID filenames.
 *
 * @param {Object} options
 * @param {string} options.subdir - Directory below `server/uploads`
 * @param {number} options.maxFileSizeMb - Per-file size limit
 * @param {string[]} [options.allowedExtensions] - Lower-case extensions to keep; anything
 *   else falls back to `fallbackExtension`. Any extension is kept when omitted.
 * @param {string} [options.fallbackExtension] - Extension used when the original is not allowed
 * @returns {import('multer').Multer}
 */
const createDiskUpload = ({ subdir, maxFileSizeMb, allowedExtensions, fallbackExtension = '' }) => {
    const uploadDir = path.join(__dirname, '../../uploads', subdir);
    if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
    }

    const storage = multer.diskStorage({
        destination: (_req, _file, cb) => {
            cb(null, uploadDir);
        },
        filename: (_req, file, cb) => {
            const ext = path.extname(file.originalname) || '';
            const safeExt = !allowedExtensions || allowedExtensions.includes(ext.toLowerCase())
                ? ext
                : fallbackExtension;
            cb(null, `${randomUUID()}${safeExt}`);
        },
    });

    return multer({
        storage,
        limits: { fileSize: maxFileSizeMb * 1024 * 1024 },
    });
};

module.exports = createDiskUpload;
