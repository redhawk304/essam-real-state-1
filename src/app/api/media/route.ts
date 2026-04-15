import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { z } from 'zod';

const mediaCreateSchema = z.object({
  entityType: z.enum(['property', 'car']),
  entityId: z.string().min(1, 'معرف الكيان مطلوب'),
  fileName: z.string().min(1, 'اسم الملف مطلوب'),
  filePath: z.string().min(1, 'مسار الملف مطلوب'),
  fileType: z.enum(['image', 'video']),
  fileSize: z.number().int().min(0).optional(),
});

// GET /api/media - List media by entityType and entityId
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const entityType = searchParams.get('entityType');
    const entityId = searchParams.get('entityId');

    const where: Record<string, unknown> = {};
    if (entityType) where.entityType = entityType;
    if (entityId) where.entityId = entityId;

    const media = await db.media.findMany({
      where: Object.keys(where).length > 0 ? where : undefined,
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });

    return NextResponse.json({ data: media });
  } catch (error) {
    console.error('Error fetching media:', error);
    return NextResponse.json(
      { error: 'فشل في جلب الوسائط' },
      { status: 500 }
    );
  }
}

// POST /api/media - Create media record
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validated = mediaCreateSchema.parse(body);

    const media = await db.media.create({
      data: {
        entityType: validated.entityType,
        entityId: validated.entityId,
        fileName: validated.fileName,
        filePath: validated.filePath,
        fileType: validated.fileType,
        fileSize: validated.fileSize,
        // Set the appropriate FK column based on entityType
        ...(validated.entityType === 'property' && { propertyId: validated.entityId }),
        ...(validated.entityType === 'car' && { carId: validated.entityId }),
      },
    });

    return NextResponse.json({ data: media }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'بيانات غير صالحة', details: error.issues },
        { status: 400 }
      );
    }
    console.error('Error creating media:', error);
    return NextResponse.json(
      { error: 'فشل في إنشاء الوسائط' },
      { status: 500 }
    );
  }
}
