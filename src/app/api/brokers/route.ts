import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { z } from 'zod';

const brokerCreateSchema = z.object({
  name: z.string().min(1, 'اسم الوسيط مطلوب'),
  phone: z.string().min(1, 'رقم الهاتف مطلوب'),
  phone2: z.string().optional(),
  email: z.string().email('بريد إلكتروني غير صالح').optional().or(z.literal('')),
  address: z.string().optional(),
  idNumber: z.string().optional(),
  notes: z.string().optional(),
  defaultCommissionRate: z.number().min(0).default(2.5),
  status: z.enum(['active', 'inactive']).default('active'),
});

// GET /api/brokers - List brokers
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q')?.trim();
    const status = searchParams.get('status');

    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (q) {
      where.OR = [
        { name: { contains: q } },
        { phone: { contains: q } },
        { phone2: { contains: q } },
        { email: { contains: q } },
        { idNumber: { contains: q } },
      ];
    }

    const brokers = await db.broker.findMany({
      where: Object.keys(where).length > 0 ? where : undefined,
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { commissions: true } },
      },
    });

    return NextResponse.json({ data: brokers });
  } catch (error) {
    console.error('Error fetching brokers:', error);
    return NextResponse.json(
      { error: 'فشل في جلب الوسطاء' },
      { status: 500 }
    );
  }
}

// POST /api/brokers - Create broker
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validated = brokerCreateSchema.parse(body);

    const broker = await db.broker.create({
      data: {
        name: validated.name,
        phone: validated.phone,
        phone2: validated.phone2 || null,
        email: validated.email || null,
        address: validated.address || null,
        idNumber: validated.idNumber || null,
        notes: validated.notes || null,
        defaultCommissionRate: validated.defaultCommissionRate,
        status: validated.status,
      },
    });

    return NextResponse.json({ data: broker }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'بيانات غير صالحة', details: error.issues },
        { status: 400 }
      );
    }
    console.error('Error creating broker:', error);
    return NextResponse.json(
      { error: 'فشل في إنشاء الوسيط' },
      { status: 500 }
    );
  }
}
