import { v2 as cloudinary } from 'cloudinary';
import { ENV } from './env.js';

// Configure Cloudinary SDK instance
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME || '',
  api_key: process.env.CLOUDINARY_API_KEY || '',
  api_secret: process.env.CLOUDINARY_API_SECRET || '',
  secure: true,
});

/**
 * Upload an in-memory image buffer directly to Cloudinary via stream.
 * Automatically downscales to max width 600px and enables auto-format (WebP/AVIF) & auto-quality
 * to consume minimum possible bandwidth and storage credits.
 *
 * @param {Buffer} buffer - File buffer from multer memoryStorage
 * @param {string} folder - Cloudinary folder prefix
 * @returns {Promise<{ secure_url: string, public_id: string }>}
 */
export const uploadImageBuffer = (buffer, folder = 'booknest/covers') => {
  return new Promise((resolve, reject) => {
    if (!process.env.CLOUDINARY_CLOUD_NAME) {
      return reject(
        new Error(
          'CLOUDINARY_CLOUD_NAME is not configured in environment variables. Please provide your Cloud Name in backend/.env.'
        )
      );
    }

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        transformation: [
          { width: 600, height: 900, crop: 'limit' },
          { quality: 'auto' },
          { fetch_format: 'auto' },
        ],
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }
        resolve(result);
      }
    );

    uploadStream.end(buffer);
  });
};

export default cloudinary;
