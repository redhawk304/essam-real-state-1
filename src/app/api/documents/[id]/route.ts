import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

type RouteParams = { params: Promise<{ id: string }> };

// DELETE /api/documents/[id] - Delete document
export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const document = await db.document.findUnique({ where: { id } });

    if (!document) {
      return NextResponse.json({ error: 'الوثيقة غير موجودة' }, { status: 404 });
    }

    await db.document.delete({ where: { id } });

    return NextResponse.json({ message: 'تم حذف الوثيقة بنجاح' });
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && (error as { code: string }).code === 'P2025') {
      return NextResponse.json({ error: 'الوثيقة غير موجودة' }, { status: 404 });
    }
    console.error('Error deleting document:', error);
    return NextResponse.json({ error: 'فشل في حذف الوثيقة' }, { status: 500 });
  }
}
