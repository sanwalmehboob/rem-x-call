const createDiskUpload = require('./createDiskUpload');

module.exports = createDiskUpload({
    subdir: 'chat',
    maxFileSizeMb: 12,
});
