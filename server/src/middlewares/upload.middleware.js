// Photo upload gate (docs/10 Step 3): multer memory buffer, 5MB cap,
// image/* only. Non-multipart requests pass through untouched, so JSON
// clients (no photo) keep working alongside multipart form clients.
const multer = require('multer');

const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // 5MB

const multerSingle = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PHOTO_BYTES, files: 1 },
  fileFilter: (req, file, cb) => {
    if (!file.mimetype || !file.mimetype.startsWith('image/')) {
      const err = new Error('Only image files are allowed (jpg, png, webp)');
      err.status = 415;
      err.code = 'INVALID_FILE_TYPE';
      return cb(err);
    }
    return cb(null, true);
  }
}).single('photo');

// Translate multer failures into the standard error envelope (docs/06 §8).
function uploadPhoto(req, res, next) {
  multerSingle(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') {
      const e = new Error('Photo must be 5MB or smaller');
      e.status = 413;
      e.code = 'PHOTO_TOO_LARGE';
      return next(e);
    }
    if (err.status) return next(err); // fileFilter rejection (415)
    const e = new Error('Invalid file upload');
    e.status = 400;
    e.code = 'UPLOAD_ERROR';
    return next(e);
  });
}

module.exports = { uploadPhoto, MAX_PHOTO_BYTES };
