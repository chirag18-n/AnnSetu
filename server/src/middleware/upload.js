import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { isCloudinaryConfigured, uploadImageBuffer } from '../config/cloudinary.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = path.resolve(__dirname, '../../uploads');

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

const storage = multer.memoryStorage();

export const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype)) {
      const err = new Error('Only JPEG, PNG, WebP, or GIF image files are allowed.');
      err.statusCode = 400;
      return cb(err);
    }
    return cb(null, true);
  },
});

/**
 * Persists uploaded image buffer via Cloudinary if configured, or saves locally to /uploads.
 * Note: local /uploads is ephemeral across cloud container redeployments (e.g., Render).
 */
export async function persistUploadedImage(file) {
  if (!file) return null;

  if (isCloudinaryConfigured) {
    return uploadImageBuffer(file.buffer, 'annsetu/donations');
  }

  const ext = MIME_TO_EXT[file.mimetype] || '.jpg';
  const safeName = `food-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
  const fullPath = path.join(uploadsDir, safeName);
  await fs.promises.writeFile(fullPath, file.buffer);
  return {
    url: `/uploads/${safeName}`,
    publicId: safeName,
  };
}
