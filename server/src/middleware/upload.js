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

const storage = multer.memoryStorage();

export const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      return cb(new Error('Only image files are allowed for food photos.'));
    }
    return cb(null, true);
  },
});

/**
 * Persists uploaded image buffer via Cloudinary if configured, or saves locally to /uploads.
 */
export async function persistUploadedImage(file) {
  if (!file) return null;

  if (isCloudinaryConfigured) {
    return uploadImageBuffer(file.buffer, 'annsetu/donations');
  }

  const ext = path.extname(file.originalname || '') || '.jpg';
  const safeName = `food-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
  const fullPath = path.join(uploadsDir, safeName);
  await fs.promises.writeFile(fullPath, file.buffer);
  return {
    url: `/uploads/${safeName}`,
    publicId: safeName,
  };
}
