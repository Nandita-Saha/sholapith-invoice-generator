import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/session';
import { uploadImage } from '@/lib/cloudinary';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    const body = await req.json();
    const { data, folder } = body;

    if (!data) {
      return NextResponse.json({ success: false, error: 'No image data provided' }, { status: 400 });
    }

    // Validate it's a valid base64 image
    if (!data.startsWith('data:image/')) {
      return NextResponse.json({ success: false, error: 'Invalid image format' }, { status: 400 });
    }

    // Check allowed formats
    const mimeMatch = data.match(/^data:(image\/[a-z]+);base64,/);
    if (!mimeMatch) {
      return NextResponse.json({ success: false, error: 'Invalid image data' }, { status: 400 });
    }

    const mime = mimeMatch[1];
    const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedMimes.includes(mime)) {
      return NextResponse.json(
        { success: false, error: 'Only JPG, PNG and WebP images are allowed' },
        { status: 400 }
      );
    }

    // Check size (base64 encoded size)
    const base64Data = data.split(',')[1];
    const sizeInBytes = Buffer.byteLength(base64Data, 'base64');
    if (sizeInBytes > 5 * 1024 * 1024) {
      return NextResponse.json({ success: false, error: 'Image must be under 5MB' }, { status: 400 });
    }

    const result = await uploadImage(data, folder || 'nupur-invoice');

    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    console.error('POST /api/upload error:', error);
    return NextResponse.json({ success: false, error: 'Failed to upload image' }, { status: 500 });
  }
}
