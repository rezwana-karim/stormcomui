import { createId } from '@paralleldrive/cuid2';

/**
 * Sanitizes and generates a safe filename for uploads.
 * - Extracts and validates extension against whitelist
 * - Blocks path traversal and suspicious characters
 * - Generates a CUID-based filename
 * @param originalName The original filename from the upload
 * @param allowedExtensions Set of allowed extensions (lowercase, no dot)
 * @returns { safeFilename: string, extension: string|null, error?: string }
 */
export function sanitizeAndGenerateFilename(
  originalName: string,
  allowedExtensions: Set<string>
): { safeFilename: string; extension: string | null; error?: string } {
  // Extract extension
  const lastDot = originalName.lastIndexOf('.')
  if (lastDot === -1) {
    return { safeFilename: '', extension: null, error: 'Missing file extension' };
  }
  const ext = originalName.substring(lastDot + 1).toLowerCase();
  // Block path traversal and suspicious chars
  if (ext.includes('/') || ext.includes('\\') || ext.includes('..')) {
    return { safeFilename: '', extension: null, error: 'Invalid extension' };
  }
  // Only allow whitelisted extensions
  if (!allowedExtensions.has(ext)) {
    return { safeFilename: '', extension: null, error: 'Extension not allowed' };
  }
  // Generate cuid-based filename
  const cuid = createId();
  const safeFilename = `${cuid}.${ext}`;
  return { safeFilename, extension: ext };
}