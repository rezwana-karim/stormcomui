/**
 * Media List API
 *
 * Lists and manages previously uploaded images with store-level authorization.
 * Enables the Image Library tab in the Media Picker.
 *
 * GET /api/media/list?storeId={id} - List all uploaded images for a store
 * DELETE /api/media/list - Delete a specific uploaded image
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { readdir, stat, unlink } from 'fs/promises';
import { join } from 'path';
import { canManageStoreMedia } from '@/lib/store-permissions';

const UPLOAD_DIR = join(process.cwd(), 'public', 'uploads');
const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif']);

interface MediaFile {
  filename: string;
  url: string;
  size: number;
  createdAt: string;
}

/**
 * GET /api/media/list?storeId={id}
 * List all uploaded images with metadata (with store-level authorization)
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Store-level authorization check
    const { searchParams } = new URL(request.url);
    const storeId = searchParams.get('storeId');

    if (!storeId) {
      return NextResponse.json(
        { error: 'Store ID is required' },
        { status: 400 }
      );
    }

    const hasPermission = await canManageStoreMedia(session.user.id, storeId);
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Forbidden: You do not have permission to access media for this store' },
        { status: 403 }
      );
    }

    let files: string[];
    try {
      files = await readdir(UPLOAD_DIR);
    } catch {
      return NextResponse.json({ files: [] });
    }

    const imageFiles = files.filter((file) => {
      const ext = file.substring(file.lastIndexOf('.')).toLowerCase();
      return IMAGE_EXTENSIONS.has(ext);
    });

    const mediaFiles: MediaFile[] = await Promise.all(
      imageFiles.map(async (filename) => {
        const filepath = join(UPLOAD_DIR, filename);
        const fileStat = await stat(filepath);
        return {
          filename,
          url: `/uploads/${filename}`,
          size: fileStat.size,
          createdAt: fileStat.birthtime.toISOString(),
        };
      }),
    );

    mediaFiles.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );

    return NextResponse.json({ files: mediaFiles });
  } catch (error) {
    console.error('Failed to list media files:', error);
    return NextResponse.json(
      { error: 'Failed to list media files' },
      { status: 500 },
    );
  }
}

/**
 * DELETE /api/media/list
 * Delete a specific uploaded image by filename (with store-level authorization)
 */
export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { filename, storeId } = body;
    
    if (!filename || typeof filename !== 'string') {
      return NextResponse.json(
        { error: 'Filename is required' },
        { status: 400 },
      );
    }

    // Store-level authorization check
    if (!storeId) {
      return NextResponse.json(
        { error: 'Store ID is required' },
        { status: 400 }
      );
    }

    const hasPermission = await canManageStoreMedia(session.user.id, storeId);
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Forbidden: You do not have permission to delete media for this store' },
        { status: 403 }
      );
    }

    // Prevent path traversal
    if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
      return NextResponse.json(
        { error: 'Invalid filename' },
        { status: 400 },
      );
    }

    const filepath = join(UPLOAD_DIR, filename);
    await unlink(filepath);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete media file:', error);
    return NextResponse.json(
      { error: 'Failed to delete file' },
      { status: 500 },
    );
  }
}
