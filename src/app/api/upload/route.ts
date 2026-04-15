import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import { db } from '@/lib/db';
import { z } from 'zod';

const uploadSchema = z.object({
  entityType: z.enum(['property', 'car']),
  entityId: z.string().min(1, 'معرف الكيان مطلوب'),
});

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const entityType = formData.get('entityType') as string;
    const entityId = formData.get('entityId') as string;

    // Validate
    const parsed = uploadSchema.safeParse({ entityType, entityId });
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'بيانات غير صالحة', details: parsed.error.issues },
        { status: 400 }
      );
    }

    if (!file) {
      return NextResponse.json(
        { error: 'لم يتم تحديد ملف' },
        { status: 400 }
      );
    }

    // Determine file type
    const isVideo = file.type.startsWith('video/');
    const fileType: 'image' | 'video' = isVideo ? 'video' : 'image';

    // Validate file type
    if (!isVideo && !file.type.startsWith('image/')) {
      return NextResponse.json(
        { error: 'نوع الملف غير مدعوم. يُرجى رفع صور أو فيديوهات فقط.' },
        { status: 400 }
      );
    }

    // Validate file size (50MB max for video, 10MB for images)
    const maxSize = isVideo ? 50 * 1024 * 1024 : 10 * 1024 * 1024;
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: `حجم الملف كبير جداً. الحد الأقصى ${isVideo ? '50' : '10'} ميغابايت.` },
        { status: 400 }
      );
    }

    // Generate unique filename
    const ext = path.extname(file.name) || (isVideo ? '.mp4' : '.jpg');
    const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;

    // Map entity type to plural folder name
    const folderName = parsed.data.entityType === 'property' ? 'properties' : 'cars';

    // Ensure upload directory exists
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', folderName);
    if (!existsSync(uploadDir)) {
      await mkdir(uploadDir, { recursive: true });
    }

    // Write file to disk
    const filePath = path.join(uploadDir, uniqueName);
    const bytes = await file.arrayBuffer();
    await writeFile(filePath, Buffer.from(bytes));

    // Create media record in database
    const webPath = `/uploads/${folderName}/${uniqueName}`;

    // Get the current max sortOrder for this entity
    const maxOrderResult = await db.media.aggregate({
      where: { entityType: parsed.data.entityType, entityId: parsed.data.entityId },
      _max: { sortOrder: true },
    });
    const nextOrder = (maxOrderResult._max.sortOrder ?? -1) + 1;

    // Create media record in database
    const media = await db.media.create({
      data: {
        entityType: parsed.data.entityType,
        entityId: parsed.data.entityId,
        fileName: file.name,
        filePath: webPath,
        fileType,
        fileSize: file.size,
        sortOrder: nextOrder,
        ...(parsed.data.entityType === 'property' && { propertyId: parsed.data.entityId }),
        ...(parsed.data.entityType === 'car' && { carId: parsed.data.entityId }),
      },
    });

    return NextResponse.json({ data: media }, { status: 201 });
  } catch (error) {
    console.error('Error uploading file:', error);
    return NextResponse.json(
      { error: 'فشل في رفع الملف' },
      { status: 500 }
    );
  }
}
