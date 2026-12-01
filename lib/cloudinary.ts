import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs/promises';
import path from 'path';

const isCloudinaryConfigured = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET &&
  !process.env.CLOUDINARY_CLOUD_NAME.includes('your-cloudinary') &&
  !process.env.CLOUDINARY_API_KEY.includes('your-cloudinary')
);

if (isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

export default cloudinary;

export async function uploadImage(
  base64Data: string,
  folder: string = 'nupur-invoice'
): Promise<{ url: string; publicId: string }> {
  // If Cloudinary is configured with valid credentials, try uploading to Cloudinary
  if (isCloudinaryConfigured) {
    try {
      const result = await cloudinary.uploader.upload(base64Data, {
        folder,
        allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
        max_bytes: 5 * 1024 * 1024, // 5MB
        transformation: [{ quality: 'auto', fetch_format: 'auto' }],
      });

      return {
        url: result.secure_url,
        publicId: result.public_id,
      };
    } catch (err) {
      console.warn('Cloudinary upload error, falling back to local storage:', err);
    }
  }

  // Resilient Local Storage Fallback:
  // Save base64 directly to public/uploads/
  try {
    const matches = base64Data.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
    if (!matches || matches.length !== 3) {
      // If it's already an existing URL or raw string, return as is
      return { url: base64Data, publicId: 'direct_data' };
    }

    const mimeType = matches[1];
    const dataBuffer = Buffer.from(matches[2], 'base64');
    let ext = 'jpg';
    if (mimeType.includes('png')) ext = 'png';
    else if (mimeType.includes('webp')) ext = 'webp';
    else if (mimeType.includes('jpeg')) ext = 'jpg';

    const filename = `img_${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${ext}`;
    const uploadsDir = path.join(process.cwd(), 'public', 'uploads');

    await fs.mkdir(uploadsDir, { recursive: true });
    const filePath = path.join(uploadsDir, filename);
    await fs.writeFile(filePath, dataBuffer);

    return {
      url: `/uploads/${filename}`,
      publicId: filename,
    };
  } catch (fsErr) {
    console.error('Local file write error, falling back to data URI:', fsErr);
    // Ultimate fallback: return base64 data URI directly so image still renders everywhere!
    return {
      url: base64Data,
      publicId: `data_${Date.now()}`,
    };
  }
}

export async function deleteImage(publicId: string): Promise<void> {
  if (isCloudinaryConfigured && !publicId.startsWith('img_') && !publicId.startsWith('data_')) {
    try {
      await cloudinary.uploader.destroy(publicId);
      return;
    } catch (err) {
      console.warn('Cloudinary delete error:', err);
    }
  }

  // Delete local file if exists
  try {
    const filePath = path.join(process.cwd(), 'public', 'uploads', publicId);
    await fs.unlink(filePath);
  } catch {
    // Ignore if file doesn't exist
  }
}
