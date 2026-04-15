import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import { db } from '@/lib/db';
import { z } from 'zod';

const uploadSchema = z.object({
  entityType: z.enum(['owner', 'property', 'car', 'contract']),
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

    // Validate file size (20MB max for documents)
    const maxSize = 20 * 1024 * 1024;
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: 'حجم الملف كبير جداً. الحد الأقصى 20 ميغابايت.' },
        { status: 400 }
      );
    }

    // Generate unique filename
    const ext = path.extname(file.name) || '.pdf';
    const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;

    // Map entity type to folder name
    const folderName = parsed.data.entityType === 'property' ? 'properties'
      : parsed.data.entityType === 'car' ? 'cars'
      : parsed.data.entityType === 'owner' ? 'owners'
      : 'contracts';

    // Ensure upload directory exists
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'documents', folderName);
    if (!existsSync(uploadDir)) {
      await mkdir(uploadDir, { recursive: true });
    }

    // Write file to disk
    const filePath = path.join(uploadDir, uniqueName);
    const bytes = await file.arrayBuffer();
    await writeFile(filePath, Buffer.from(bytes));

    // Determine file type from extension
    const extLower = ext.toLowerCase().replace('.', '');
    const fileType = ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(extLower)
      ? 'image'
      : ['mp4', 'avi', 'mov', 'mkv'].includes(extLower)
        ? 'video'
        : extLower;

    // Create document record in database
    const webPath = `/uploads/documents/${folderName}/${uniqueName}`;

    // Get the current max sortOrder for this entity
    const maxOrderResult = await db.document.aggregate({
      where: { entityType: parsed.data.entityType, entityId: parsed.data.entityId },
      _max: { sortOrder: true },
    });
    const nextOrder = (maxOrderResult._max.sortOrder ?? -1) + 1;

    const document = await db.document.create({
      data: {
        entityType: parsed.data.entityType,
        entityId: parsed.data.entityId,
        fileName: file.name,
        filePath: webPath,
        fileType,
        fileSize: file.size,
        sortOrder: nextOrder,
        ...(parsed.data.entityType === 'owner' && { ownerId: parsed.data.entityId }),
        ...(parsed.data.entityType === 'property' && { propertyId: parsed.data.entityId }),
        ...(parsed.data.entityType === 'car' && { carId: parsed.data.entityId }),
      },
    });

    return NextResponse.json({ data: document }, { status: 201 });
  } catch (error) {
    console.error('Error uploading document:', error);
    return NextResponse.json(
      { error: 'فشل في رفع المستند' },
      { status: 500 }
    );
  }
}
