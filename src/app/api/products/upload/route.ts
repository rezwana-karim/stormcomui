// src/app/api/products/upload/route.ts
// Product Image Upload API
// Supports file uploads up to 10MB
// Note: In production, integrate with Vercel Blob Storage or similar service

// Allow up to 30s for large file uploads; increase body size limit to 12MB
export const maxDuration = 30;

import { apiHandler, createSuccessResponse } from '@/lib/api-middleware';
import { verifyStoreAccess } from '@/lib/get-current-user';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';
import { sanitizeAndGenerateFilename } from '@/lib/utils/sanitize-filename';

// Maximum file size: 10MB
const MAX_FILE_SIZE = 10 * 1024 * 1024;

// Allowed image MIME types
// Note: SVG is intentionally excluded to prevent stored XSS attacks
const ALLOWED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
];

// Validate storeId to prevent directory traversal attacks
// Primary validation: CUID format (25 chars, starts with 'c', lowercase alphanumeric)
// Fallback validation: general safe alphanumeric for backward compatibility
function isValidStoreId(storeId: string): boolean {
  // Standard CUID format: exactly 25 chars, starts with 'c', lowercase alphanumeric
  const cuidRegex = /^c[a-z0-9]{24}$/;
  
  // CUID2 format: 21-24 lowercase alphanumeric characters
  const cuid2Regex = /^[a-z0-9]{21,24}$/;
  
  // Fallback: safe alphanumeric pattern for legacy/custom IDs
  // Allows lowercase, digits, hyphens, and underscores (10-50 chars)
  // Does NOT allow uppercase, dots, slashes, or other special characters to prevent path traversal
  const safeIdRegex = /^[a-z0-9_-]{10,50}$/;
  
  return (
    cuidRegex.test(storeId) ||
    cuid2Regex.test(storeId) ||
    safeIdRegex.test(storeId)
  );
}

// POST /api/products/upload - Upload product image
export const POST = apiHandler(
  { permission: 'products:create' },
  async (request) => {
    // Get form data
    const formData = await request.formData();
    const file = formData.get('image') as File | null;
    const storeId = formData.get('storeId') as string | null;

    if (!file) {
      throw new Error('No image file provided');
    }

    if (!storeId) {
      throw new Error('storeId is required');
    }

    // Validate storeId to prevent directory traversal attacks
    if (!isValidStoreId(storeId)) {
      throw new Error('Invalid storeId format');
    }

    // Verify user has access to this store (multi-tenant security)
    const hasStoreAccess = await verifyStoreAccess(storeId);
    if (!hasStoreAccess) {
      throw new Error('Access denied. You do not have permission to upload to this store.');
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      throw new Error(`File size exceeds maximum allowed size of ${MAX_FILE_SIZE / (1024 * 1024)}MB`);
    }

    // Validate file type
    if (!ALLOWED_TYPES.includes(file.type)) {
      throw new Error('Unsupported file type');
    }

    // Sanitize and generate filename
    const { safeFilename, extension: _extension, error: filenameError } = sanitizeAndGenerateFilename(
      file.name,
      new Set(['jpg', 'jpeg', 'png', 'webp', 'gif'])
    );
    if (filenameError) {
      throw new Error(filenameError);
    }
    // Use safeFilename for saving the file

    // Read file buffer
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Generate unique filename
    const uniqueFileName = safeFilename;
    
    // Create upload directory for store if it doesn't exist
    const uploadDir = join(process.cwd(), 'public', 'uploads', 'products', storeId);
    if (!existsSync(uploadDir)) {
      await mkdir(uploadDir, { recursive: true });
    }

    // Save file
    const filePath = join(uploadDir, uniqueFileName);
    await writeFile(filePath, buffer);

    // Generate URL
    const url = `/uploads/products/${storeId}/${uniqueFileName}`;

    return createSuccessResponse({
      success: true,
      url,
      filename: uniqueFileName,
      originalName: file.name,
      size: file.size,
      type: file.type,
    }, 201);
  }
);

// Handle multiple image uploads
export const PUT = apiHandler(
  { permission: 'products:create' },
  async (request) => {
    // Get form data
    const formData = await request.formData();
    const files = formData.getAll('images') as File[];
    const storeId = formData.get('storeId') as string | null;

    if (!files || files.length === 0) {
      throw new Error('No image files provided');
    }

    if (!storeId) {
      throw new Error('storeId is required');
    }

    // Validate storeId to prevent directory traversal attacks
    if (!isValidStoreId(storeId)) {
      throw new Error('Invalid storeId format');
    }

    // Verify user has access to this store (multi-tenant security)
    const hasStoreAccess = await verifyStoreAccess(storeId);
    if (!hasStoreAccess) {
      throw new Error('Access denied. You do not have permission to upload to this store.');
    }

    // Limit number of files per upload
    if (files.length > 10) {
      throw new Error('Maximum 10 images can be uploaded at once');
    }

    // Create upload directory for store if it doesn't exist
    const uploadDir = join(process.cwd(), 'public', 'uploads', 'products', storeId);
    if (!existsSync(uploadDir)) {
      await mkdir(uploadDir, { recursive: true });
    }

    const results: Array<{
      success: boolean;
      url?: string;
      filename?: string;
      originalName: string;
      error?: string;
    }> = [];

    for (const file of files) {
      try {
        // Validate file size
        if (file.size > MAX_FILE_SIZE) {
          results.push({
            success: false,
            originalName: file.name,
            error: `File size exceeds maximum allowed size of ${MAX_FILE_SIZE / (1024 * 1024)}MB`,
          });
          continue;
        }

        // Validate file type
        if (!ALLOWED_TYPES.includes(file.type)) {
          results.push({
            success: false,
            originalName: file.name,
            error: `Invalid file type. Allowed types: ${ALLOWED_TYPES.join(', ')}`,
          });
          continue;
        }

        // Read file buffer
        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);

        // Sanitize and generate filename
        const { safeFilename, extension: _extension, error: filenameError } = sanitizeAndGenerateFilename(
          file.name,
          new Set(['jpg', 'jpeg', 'png', 'webp', 'gif'])
        );
        if (filenameError) {
          throw new Error(filenameError);
        }
        // Use safeFilename for saving the file

        // Generate unique filename
        const uniqueFileName = safeFilename;
        
        // Save file
        const filePath = join(uploadDir, uniqueFileName);
        await writeFile(filePath, buffer);

        // Generate URL
        const url = `/uploads/products/${storeId}/${uniqueFileName}`;

        results.push({
          success: true,
          url,
          filename: uniqueFileName,
          originalName: file.name,
        });
      } catch (error) {
        results.push({
          success: false,
          originalName: file.name,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    const successCount = results.filter(r => r.success).length;
    const urls = results.filter(r => r.success).map(r => r.url);

    return createSuccessResponse({
      success: successCount > 0,
      uploaded: successCount,
      total: files.length,
      urls,
      results,
    });
  }
);

