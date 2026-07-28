const createDiskUpload = require('./createDiskUpload');

module.exports = createDiskUpload({
    subdir: 'avatars',
    maxFileSizeMb: 5,
    allowedExtensions: ['.png', '.jpg', '.jpeg', '.webp'],
    fallbackExtension: '.jpg',
});
