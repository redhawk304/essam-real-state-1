import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

type RouteParams = { params: Promise<{ id: string }> };

// DELETE /api/media/[id] - Delete media
export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const media = await db.media.findUnique({ where: { id } });

    if (!media) {
      return NextResponse.json({ error: 'الوسائط غير موجودة' }, { status: 404 });
    }

    await db.media.delete({ where: { id } });

    return NextResponse.json({ message: 'تم حذف الوسائط بنجاح' });
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && (error as { code: string }).code === 'P2025') {
      return NextResponse.json({ error: 'الوسائط غير موجودة' }, { status: 404 });
    }
    console.error('Error deleting media:', error);
    return NextResponse.json({ error: 'فشل في حذف الوسائط' }, { status: 500 });
  }
}
