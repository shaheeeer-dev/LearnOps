import { v2 as cloudinary } from 'cloudinary';

/**
 * Configure Cloudinary from environment variables.
 * This runs once when the module is first imported.
 */
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

/**
 * Generate signed upload parameters for a direct browser-to-Cloudinary upload.
 * The frontend uses these params to upload without ever exposing the API secret.
 *
 * @param userId - Used to scope the public_id so each user has their own folder.
 * @returns Signed params including `signature`, `timestamp`, `api_key`, `cloud_name`, and `upload_url`.
 */
export function generateSignedUploadParams(userId: string) {
  const timestamp = Math.round(Date.now() / 1000);
  const folder = `learnops/avatars/${userId}`;
  const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET || process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

  // Params that MUST match what the browser sends in the upload request
  const paramsToSign: Record<string, string | number> = {
    folder,
    timestamp,
  };

  if (uploadPreset) {
    paramsToSign.upload_preset = uploadPreset;
  }

  const signature = cloudinary.utils.api_sign_request(paramsToSign, process.env.CLOUDINARY_API_SECRET!);

  return {
    signature,
    timestamp,
    api_key: process.env.CLOUDINARY_API_KEY!,
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME!,
    folder,
    upload_preset: uploadPreset || undefined,
    upload_url: `https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload`,
  };
}

/**
 * Delete an image from Cloudinary by its public ID.
 * Called when a user removes their avatar or replaces it.
 *
 * @param publicId - The Cloudinary public_id of the image to delete.
 */
export async function deleteCloudinaryImage(publicId: string): Promise<void> {
  try {
    await cloudinary.uploader.destroy(publicId, { invalidate: true });
  } catch {
    // Non-fatal: if deletion fails, log and continue
    console.warn(`[Cloudinary] Failed to delete image with public_id: ${publicId}`);
  }
}

/**
 * Extract the Cloudinary public_id from a Cloudinary URL.
 * Example: https://res.cloudinary.com/mycloudname/image/upload/v1234/learnops/avatars/user-id/avatar.webp
 * → "learnops/avatars/user-id/avatar"
 *
 * @param url - The full Cloudinary URL.
 * @returns The public_id string, or null if not parseable.
 */
export function extractPublicIdFromUrl(url: string): string | null {
  try {
    const match = url.match(/\/image\/upload\/(?:v\d+\/)?(.+?)(?:\.[a-z]+)?$/i);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}
