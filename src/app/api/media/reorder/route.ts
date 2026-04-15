import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { z } from 'zod';

const reorderSchema = z.object({
  items: z.array(z.object({
    id: z.string().min(1),
    sortOrder: z.number().int().min(0),
  })).min(1),
});

// PUT /api/media/reorder - Batch update media order
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const validated = reorderSchema.parse(body);

    await db.$transaction(
      validated.items.map((item) =>
        db.media.update({
          where: { id: item.id },
          data: { sortOrder: item.sortOrder },
        })
      )
    );

    return NextResponse.json({ message: 'تم تحديث الترتيب بنجاح' });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'بيانات غير صالحة', details: error.issues },
        { status: 400 }
      );
    }
    console.error('Error reordering media:', error);
    return NextResponse.json(
      { error: 'فشل في تحديث الترتيب' },
      { status: 500 }
    );
  }
}
