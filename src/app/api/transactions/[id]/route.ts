import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { z } from 'zod';

const transactionUpdateSchema = z.object({
  type: z.enum(['income', 'expense']).optional(),
  amount: z.number().min(0).optional(),
  currency: z.enum(['SYP', 'USD']).optional(),
  category: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
  referenceId: z.string().optional().nullable(),
  date: z.string().optional(),
});

type RouteParams = { params: Promise<{ id: string }> };

// GET /api/transactions/[id] - Get single transaction
export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const transaction = await db.transaction.findUnique({
      where: { id },
    });

    if (!transaction) {
      return NextResponse.json({ error: 'المعاملة المالية غير موجودة' }, { status: 404 });
    }

    return NextResponse.json({ data: transaction });
  } catch (error) {
    console.error('Error fetching transaction:', error);
    return NextResponse.json({ error: 'فشل في جلب المعاملة المالية' }, { status: 500 });
  }
}

// PUT /api/transactions/[id] - Update transaction
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();
    const validated = transactionUpdateSchema.parse(body);

    const transaction = await db.transaction.update({
      where: { id },
      data: {
        ...(validated.type !== undefined && { type: validated.type }),
        ...(validated.amount !== undefined && { amount: validated.amount }),
        ...(validated.currency !== undefined && { currency: validated.currency }),
        ...(validated.category !== undefined && { category: validated.category }),
        ...(validated.description !== undefined && { description: validated.description }),
        ...(validated.referenceId !== undefined && { referenceId: validated.referenceId }),
        ...(validated.date !== undefined && { date: new Date(validated.date) }),
      },
    });

    return NextResponse.json({ data: transaction });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'بيانات غير صالحة', details: error.issues },
        { status: 400 }
      );
    }
    if (error && typeof error === 'object' && 'code' in error && (error as { code: string }).code === 'P2025') {
      return NextResponse.json({ error: 'المعاملة المالية غير موجودة' }, { status: 404 });
    }
    console.error('Error updating transaction:', error);
    return NextResponse.json({ error: 'فشل في تحديث المعاملة المالية' }, { status: 500 });
  }
}

// DELETE /api/transactions/[id] - Delete transaction
export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const transaction = await db.transaction.findUnique({ where: { id } });

    if (!transaction) {
      return NextResponse.json({ error: 'المعاملة المالية غير موجودة' }, { status: 404 });
    }

    await db.transaction.delete({ where: { id } });

    return NextResponse.json({ message: 'تم حذف المعاملة المالية بنجاح' });
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && (error as { code: string }).code === 'P2025') {
      return NextResponse.json({ error: 'المعاملة المالية غير موجودة' }, { status: 404 });
    }
    console.error('Error deleting transaction:', error);
    return NextResponse.json({ error: 'فشل في حذف المعاملة المالية' }, { status: 500 });
  }
}
