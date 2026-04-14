import { NextRequest, NextResponse } from 'next/server';
import { readFile, writeFile, mkdir } from 'fs/promises';
import path from 'path';
import sharp from 'sharp';
import { randomUUID } from 'crypto';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

// POST /api/watermark - Add logo watermark to image
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'لم يتم تحديد ملف' }, { status: 400 });
    }

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: 'نوع الملف غير مدعوم. الأنواع المدعومة: JPEG, PNG, WebP' },
        { status: 400 }
      );
    }

    // Read the uploaded image
    const imageBuffer = Buffer.from(await file.arrayBuffer());

    // Read the logo SVG
    const logoPath = path.join(process.cwd(), 'public', 'uploads', 'logo', 'company-logo.svg');
    let logoBuffer: Buffer;
    try {
      logoBuffer = await readFile(logoPath);
    } catch {
      return NextResponse.json(
        { error: 'ملف الشعار غير موجود' },
        { status: 400 }
      );
    }

    // Get image metadata to determine watermark size
    const image = sharp(imageBuffer);
    const metadata = await image.metadata();
    const imageWidth = metadata.width || 800;

    // Resize logo to be about 15% of image width, max 200px
    const logoWidth = Math.min(Math.round(imageWidth * 0.15), 200);
    const logoResized = await sharp(logoBuffer)
      .resize(logoWidth)
      .png()
      .toBuffer();

    // Composite the logo onto the image at top-left with padding
    const padding = Math.round(imageWidth * 0.03);
    const logoPadded = await sharp(logoResized)
      .extend({
        top: padding,
        left: padding,
        right: padding,
        bottom: padding,
        background: { r: 255, g: 255, b: 255, alpha: 0.7 },
      })
      .toBuffer();

    const watermarked = await image
      .composite([
        {
          input: logoPadded,
          gravity: 'northwest',
        },
      ])
      .toBuffer();

    // Save the watermarked image
    const outputDir = path.join(process.cwd(), 'public', 'uploads', 'watermarked');
    await mkdir(outputDir, { recursive: true });

    const ext = path.extname(file.name) || '.png';
    const uniqueName = `${randomUUID()}_watermarked${ext}`;
    const outputPath = path.join(outputDir, uniqueName);

    // Determine output format
    let outputFormat = 'jpeg';
    if (file.type === 'image/png') outputFormat = 'png';
    if (file.type === 'image/webp') outputFormat = 'webp';

    await sharp(watermarked)
      .toFormat(outputFormat as 'jpeg' | 'png' | 'webp', { quality: 90 })
      .toFile(outputPath);

    const publicPath = `/uploads/watermarked/${uniqueName}`;

    return NextResponse.json({
      data: {
        fileName: `watermarked_${file.name}`,
        filePath: publicPath,
        fileType: 'image',
        fileSize: (await sharp(watermarked).toBuffer()).length,
      },
    });
  } catch (error) {
    console.error('Error applying watermark:', error);
    return NextResponse.json(
      { error: 'فشل في إضافة الشعار' },
      { status: 500 }
    );
  }
}
