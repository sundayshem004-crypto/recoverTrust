const multer = require("multer");

const chatUpload = multer({
    storage: multer.memoryStorage(),

    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith("image/")) {
            cb(null, true);
        } else {
            cb(new Error("Only image files are allowed."), false);
        }
    },

    limits: {
        fileSize: 15 * 1024 * 1024
    }
});

module.exports = chatUpload; 