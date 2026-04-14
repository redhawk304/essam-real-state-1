import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { z } from 'zod';

const paymentUpdateSchema = z.object({
  amount: z.number().min(0).optional(),
  currency: z.enum(['SYP', 'USD']).optional(),
  dueDate: z.string().optional(),
  status: z.enum(['pending', 'paid', 'overdue']).optional(),
  notes: z.string().optional().nullable(),
});

const paymentMarkPaidSchema = z.object({
  status: z.literal('paid'),
});

type RouteParams = { params: Promise<{ id: string }> };

// GET /api/payments/[id] - Get single payment
export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const payment = await db.payment.findUnique({
      where: { id },
      include: {
        contract: {
          include: {
            customer: true,
            owner: { select: { id: true, name: true } },
            property: { select: { id: true, title: true } },
            car: { select: { id: true, title: true } },
          },
        },
      },
    });

    if (!payment) {
      return NextResponse.json({ error: 'الدفعة غير موجودة' }, { status: 404 });
    }

    return NextResponse.json({ data: payment });
  } catch (error) {
    console.error('Error fetching payment:', error);
    return NextResponse.json({ error: 'فشل في جلب الدفعة' }, { status: 500 });
  }
}

// PUT /api/payments/[id] - Update payment (or mark as paid)
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();

    const existingPayment = await db.payment.findUnique({
      where: { id },
    });

    if (!existingPayment) {
      return NextResponse.json({ error: 'الدفعة غير موجودة' }, { status: 404 });
    }

    // If marking as paid, set paidDate
    const isMarkingAsPaid = body.status === 'paid' && existingPayment.status !== 'paid';

    const validated = paymentUpdateSchema.parse(body);

    const payment = await db.payment.update({
      where: { id },
      data: {
        ...(validated.amount !== undefined && { amount: validated.amount }),
        ...(validated.currency !== undefined && { currency: validated.currency }),
        ...(validated.dueDate !== undefined && { dueDate: new Date(validated.dueDate) }),
        ...(validated.status !== undefined && { status: validated.status }),
        ...(validated.notes !== undefined && { notes: validated.notes }),
        ...(isMarkingAsPaid && { paidDate: new Date() }),
        ...(!isMarkingAsPaid && validated.status === 'pending' && { paidDate: null }),
      },
      include: {
        contract: {
          select: {
            id: true,
            contractNumber: true,
            customer: { select: { id: true, name: true } },
          },
        },
      },
    });

    return NextResponse.json({ data: payment });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'بيانات غير صالحة', details: error.issues },
        { status: 400 }
      );
    }
    if (error && typeof error === 'object' && 'code' in error && (error as { code: string }).code === 'P2025') {
      return NextResponse.json({ error: 'الدفعة غير موجودة' }, { status: 404 });
    }
    console.error('Error updating payment:', error);
    return NextResponse.json({ error: 'فشل في تحديث الدفعة' }, { status: 500 });
  }
}

// DELETE /api/payments/[id] - Delete payment
export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const payment = await db.payment.findUnique({ where: { id } });

    if (!payment) {
      return NextResponse.json({ error: 'الدفعة غير موجودة' }, { status: 404 });
    }

    await db.payment.delete({ where: { id } });

    return NextResponse.json({ message: 'تم حذف الدفعة بنجاح' });
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && (error as { code: string }).code === 'P2025') {
      return NextResponse.json({ error: 'الدفعة غير موجودة' }, { status: 404 });
    }
    console.error('Error deleting payment:', error);
    return NextResponse.json({ error: 'فشل في حذف الدفعة' }, { status: 500 });
  }
}
