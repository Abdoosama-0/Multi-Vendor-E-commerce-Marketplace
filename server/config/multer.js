const storage = require('./cloudinary')
const multer = require("multer");

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 10 },
  fileFilter: (req, file, cb) => {
    if (!/^image\//.test(file.mimetype)) return cb(new Error('Only image files are allowed'))
    cb(null, true)
  },
});
module.exports = upload
