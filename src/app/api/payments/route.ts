import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { z } from 'zod';

const paymentCreateSchema = z.object({
  contractId: z.string().min(1, 'رقم العقد مطلوب'),
  amount: z.number().min(0, 'المبلغ مطلوب'),
  currency: z.enum(['SYP', 'USD']).default('SYP'),
  dueDate: z.string().min(1, 'تاريخ الاستحقاق مطلوب'),
  notes: z.string().optional().nullable(),
});

// GET /api/payments - List payments
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const contractId = searchParams.get('contractId');

    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (contractId) where.contractId = contractId;

    const payments = await db.payment.findMany({
      where: Object.keys(where).length > 0 ? where : undefined,
      orderBy: { dueDate: 'asc' },
      include: {
        contract: {
          select: {
            id: true,
            contractNumber: true,
            contractType: true,
            customer: { select: { id: true, name: true } },
          },
        },
      },
    });

    return NextResponse.json({ data: payments });
  } catch (error) {
    console.error('Error fetching payments:', error);
    return NextResponse.json(
      { error: 'فشل في جلب المدفوعات' },
      { status: 500 }
    );
  }
}

// POST /api/payments - Create payment
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validated = paymentCreateSchema.parse(body);

    const payment = await db.payment.create({
      data: {
        contractId: validated.contractId,
        amount: validated.amount,
        currency: validated.currency,
        dueDate: new Date(validated.dueDate),
        notes: validated.notes,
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

    return NextResponse.json({ data: payment }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'بيانات غير صالحة', details: error.issues },
        { status: 400 }
      );
    }
    if (error && typeof error === 'object' && 'code' in error && (error as { code: string }).code === 'P2003') {
      return NextResponse.json({ error: 'العقد غير موجود' }, { status: 400 });
    }
    console.error('Error creating payment:', error);
    return NextResponse.json(
      { error: 'فشل في إنشاء الدفعة' },
      { status: 500 }
    );
  }
}
