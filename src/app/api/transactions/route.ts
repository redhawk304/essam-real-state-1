import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { z } from 'zod';

const transactionCreateSchema = z.object({
  type: z.enum(['income', 'expense']),
  amount: z.number().min(0, 'المبلغ مطلوب'),
  currency: z.enum(['SYP', 'USD']).default('SYP'),
  category: z.string().optional(),
  description: z.string().optional(),
  referenceId: z.string().optional(),
  date: z.string().optional(),
});

// GET /api/transactions - List transactions
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const category = searchParams.get('category');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    const where: Record<string, unknown> = {};
    if (type) where.type = type;
    if (category) where.category = category;
    if (startDate || endDate) {
      const dateFilter: Record<string, unknown> = {};
      if (startDate) dateFilter.gte = new Date(startDate);
      if (endDate) dateFilter.lte = new Date(endDate);
      where.date = dateFilter;
    }

    const transactions = await db.transaction.findMany({
      where: Object.keys(where).length > 0 ? where : undefined,
      orderBy: { date: 'desc' },
    });

    return NextResponse.json({ data: transactions });
  } catch (error) {
    console.error('Error fetching transactions:', error);
    return NextResponse.json(
      { error: 'فشل في جلب المعاملات المالية' },
      { status: 500 }
    );
  }
}

// POST /api/transactions - Create transaction
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validated = transactionCreateSchema.parse(body);

    const transaction = await db.transaction.create({
      data: {
        type: validated.type,
        amount: validated.amount,
        currency: validated.currency,
        category: validated.category || null,
        description: validated.description || null,
        referenceId: validated.referenceId || null,
        date: validated.date ? new Date(validated.date) : new Date(),
      },
    });

    return NextResponse.json({ data: transaction }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'بيانات غير صالحة', details: error.issues },
        { status: 400 }
      );
    }
    console.error('Error creating transaction:', error);
    return NextResponse.json(
      { error: 'فشل في إنشاء المعاملة المالية' },
      { status: 500 }
    );
  }
}
