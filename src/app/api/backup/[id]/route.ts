import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { z } from 'zod';

const backupUpdateSchema = z.object({
  name: z.string().min(1).optional(),
  frequency: z.enum(['daily', 'weekly', 'monthly']).optional(),
  time: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  enabled: z.boolean().optional(),
});

type RouteParams = { params: Promise<{ id: string }> };

// PUT /api/backup/[id] - Update backup schedule
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();
    const validated = backupUpdateSchema.parse(body);

    const schedule = await db.backupSchedule.findUnique({ where: { id } });
    if (!schedule) {
      return NextResponse.json({ error: 'جدول النسخ الاحتياطي غير موجود' }, { status: 404 });
    }

    const updated = await db.backupSchedule.update({
      where: { id },
      data: {
        ...(validated.name !== undefined && { name: validated.name }),
        ...(validated.frequency !== undefined && { frequency: validated.frequency }),
        ...(validated.time !== undefined && { time: validated.time }),
        ...(validated.enabled !== undefined && { enabled: validated.enabled }),
      },
    });

    return NextResponse.json({ data: updated });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'بيانات غير صالحة', details: error.issues },
        { status: 400 }
      );
    }
    if (error && typeof error === 'object' && 'code' in error && (error as { code: string }).code === 'P2025') {
      return NextResponse.json({ error: 'جدول النسخ الاحتياطي غير موجود' }, { status: 404 });
    }
    console.error('Error updating backup schedule:', error);
    return NextResponse.json({ error: 'فشل في تحديث جدول النسخ الاحتياطي' }, { status: 500 });
  }
}

// DELETE /api/backup/[id] - Delete backup schedule
export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const schedule = await db.backupSchedule.findUnique({ where: { id } });

    if (!schedule) {
      return NextResponse.json({ error: 'جدول النسخ الاحتياطي غير موجود' }, { status: 404 });
    }

    await db.backupSchedule.delete({ where: { id } });

    return NextResponse.json({ message: 'تم حذف جدول النسخ الاحتياطي بنجاح' });
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && (error as { code: string }).code === 'P2025') {
      return NextResponse.json({ error: 'جدول النسخ الاحتياطي غير موجود' }, { status: 404 });
    }
    console.error('Error deleting backup schedule:', error);
    return NextResponse.json({ error: 'فشل في حذف جدول النسخ الاحتياطي' }, { status: 500 });
  }
}
