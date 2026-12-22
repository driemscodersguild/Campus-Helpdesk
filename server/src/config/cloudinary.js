// Cloudinary photo uploads — config from CLOUDINARY_* env vars (docs/10 Step 3).
// Never logged, never committed: .env is git-ignored (see .env.example).
const { v2: cloudinary } = require('cloudinary');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true
});

// Upload a memory buffer as an image; resolves with the Cloudinary result
// (result.secure_url is what gets stored in tickets.photo_url).
const uploadImage = (buffer, folder = 'campus-helpdesk/tickets') =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: 'image' },
      (err, result) => (err ? reject(err) : resolve(result))
    );
    stream.end(buffer);
  });

module.exports = { cloudinary, uploadImage };
