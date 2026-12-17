import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/jwt';
import { getR2Config, makeObjectKey, presignUpload, publicUrlFor, R2_PREFIX } from '@/lib/r2';

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];
const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_ZIP_BYTES = 5 * 1024 * 1024 * 1024; // 5 GB (R2 single-PUT limit)

function formatSize(bytes: number): string {
  if (bytes >= 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/**
 * Step 1 of an upload. The browser sends the file's name, type and size;
 * we answer with a signed URL it PUTs the file to directly (so large ZIPs
 * never pass through Vercel), plus the value to save on the product.
 *
 * Body: { type: 'image' | 'zip', fileName: string, contentType: string, size: number }
 */
export async function POST(request: Request) {
  try {
    const authUser = await requireAdmin(request);
    if (!authUser) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const cfg = getR2Config();
    if (!cfg) {
      return NextResponse.json(
        { message: 'File storage is not configured. Add the R2_* environment variables in Vercel.' },
        { status: 503 }
      );
    }

    const { type, fileName, contentType, size } = await request.json();
    if (typeof fileName !== 'string' || !fileName || typeof size !== 'number' || size <= 0) {
      return NextResponse.json({ message: 'Invalid file details' }, { status: 400 });
    }

    if (type === 'image') {
      if (!IMAGE_TYPES.includes(contentType)) {
        return NextResponse.json({ message: 'Only JPEG, PNG, WebP, GIF or AVIF images are allowed' }, { status: 400 });
      }
      if (size > MAX_IMAGE_BYTES) {
        return NextResponse.json({ message: 'Image is larger than 10 MB' }, { status: 400 });
      }
      const key = makeObjectKey('images', fileName);
      return NextResponse.json({
        uploadUrl: presignUpload(cfg, 'public', key),
        value: publicUrlFor(cfg, key),
        size: formatSize(size),
      });
    }

    if (type === 'zip') {
      if (!/\.(zip|rar|7z)$/i.test(fileName)) {
        return NextResponse.json({ message: 'Only .zip, .rar or .7z files are allowed' }, { status: 400 });
      }
      if (size > MAX_ZIP_BYTES) {
        return NextResponse.json({ message: 'File is larger than 5 GB' }, { status: 400 });
      }
      const key = makeObjectKey('files', fileName);
      return NextResponse.json({
        uploadUrl: presignUpload(cfg, 'private', key),
        value: `${R2_PREFIX}${key}`,
        size: formatSize(size),
      });
    }

    return NextResponse.json({ message: 'Unknown upload type' }, { status: 400 });
  } catch (err) {
    console.error('Upload signing error:', err);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}
