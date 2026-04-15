import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { z } from 'zod';

const documentCreateSchema = z.object({
  entityType: z.enum(['owner', 'property', 'car', 'contract']),
  entityId: z.string().min(1, 'معرف الكيان مطلوب'),
  fileName: z.string().min(1, 'اسم الملف مطلوب'),
  filePath: z.string().min(1, 'مسار الملف مطلوب'),
  fileType: z.string().min(1, 'نوع الملف مطلوب'),
  fileSize: z.number().int().min(0).optional(),
});

// GET /api/documents - List documents by entityType and entityId
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const entityType = searchParams.get('entityType');
    const entityId = searchParams.get('entityId');

    const where: Record<string, unknown> = {};
    if (entityType) where.entityType = entityType;
    if (entityId) where.entityId = entityId;

    const documents = await db.document.findMany({
      where: Object.keys(where).length > 0 ? where : undefined,
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });

    return NextResponse.json({ data: documents });
  } catch (error) {
    console.error('Error fetching documents:', error);
    return NextResponse.json(
      { error: 'فشل في جلب الوثائق' },
      { status: 500 }
    );
  }
}

// POST /api/documents - Create document record
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validated = documentCreateSchema.parse(body);

    const document = await db.document.create({
      data: {
        entityType: validated.entityType,
        entityId: validated.entityId,
        fileName: validated.fileName,
        filePath: validated.filePath,
        fileType: validated.fileType,
        fileSize: validated.fileSize,
        // Set the appropriate FK column based on entityType
        ...(validated.entityType === 'owner' && { ownerId: validated.entityId }),
        ...(validated.entityType === 'property' && { propertyId: validated.entityId }),
        ...(validated.entityType === 'car' && { carId: validated.entityId }),
      },
    });

    return NextResponse.json({ data: document }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'بيانات غير صالحة', details: error.issues },
        { status: 400 }
      );
    }
    console.error('Error creating document:', error);
    return NextResponse.json(
      { error: 'فشل في إنشاء الوثيقة' },
      { status: 500 }
    );
  }
}
