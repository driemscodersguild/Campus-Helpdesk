// Photo upload gate (docs/10 Step 3, security per docs/08 §5): multer memory
// buffer, 5MB cap, jpeg/png/webp only (no SVG — it can carry scripts), with a
// magic-byte sniff so a spoofed mimetype can't smuggle other content through.
// Non-multipart requests pass through untouched, so JSON clients (no photo)
// keep working alongside multipart form clients.
const multer = require('multer');

const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // 5MB
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'];

// Identify real content from the first bytes; null = not a supported image.
function sniffImage(buf) {
  if (!buf || buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'image/png';
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

const multerSingle = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PHOTO_BYTES, files: 1 },
  fileFilter: (req, file, cb) => {
    if (!file.mimetype || !ALLOWED_MIME.includes(file.mimetype)) {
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
    if (!err) {
      // Content check runs after the buffer exists (fileFilter only saw the
      // declared mimetype). No file → nothing to sniff.
      if (req.file && !sniffImage(req.file.buffer)) {
        const e = new Error('Uploaded file content is not a valid image');
        e.status = 415;
        e.code = 'INVALID_FILE_TYPE';
        return next(e);
      }
      return next();
    }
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
