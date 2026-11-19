import { Router } from 'express';
import multer from 'multer';
import { uploadImageBuffer } from '../config/cloudinary.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/rbac.middleware.js';

const router = Router();

// Configure in-memory multer storage
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB ceiling
  },
  fileFilter: (req, file, cb) => {
    const allowedMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only JPEG, PNG, WebP, and AVIF images are accepted.'));
    }
  },
});

/**
 * Upload Book Cover Image to Cloudinary
 * POST /api/upload/cover
 * Form-data: 'cover' (file)
 */
router.post(
  '/cover',
  authenticate,
  requireRole(['admin', 'librarian']),
  upload.single('cover'),
  async (req, res, next) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'NO_FILE_UPLOADED',
            message: 'Please attach an image file to upload.',
          },
        });
      }

      const uploadResult = await uploadImageBuffer(req.file.buffer, 'booknest/covers');

      return res.status(200).json({
        success: true,
        message: 'Cover image successfully uploaded to Cloudinary CDN.',
        data: {
          url: uploadResult.secure_url,
          publicId: uploadResult.public_id,
          format: uploadResult.format,
          bytes: uploadResult.bytes,
        },
      });
    } catch (err) {
      if (err.message?.includes('CLOUDINARY_CLOUD_NAME')) {
        return res.status(500).json({
          success: false,
          error: {
            code: 'CLOUDINARY_NOT_CONFIGURED',
            message: err.message,
          },
        });
      }
      next(err);
    }
  }
);

export default router;
