import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { z } from 'zod';

const customerCreateSchema = z.object({
  name: z.string().min(1, 'اسم العميل مطلوب'),
  phone: z.string().min(1, 'رقم الهاتف مطلوب'),
  phone2: z.string().optional(),
  email: z.string().email('بريد إلكتروني غير صالح').optional().or(z.literal('')),
  address: z.string().optional(),
  idNumber: z.string().optional(),
  notes: z.string().optional(),
});

// GET /api/customers - List customers
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q')?.trim();

    const customers = await db.customer.findMany({
      where: q
        ? {
            OR: [
              { name: { contains: q } },
              { phone: { contains: q } },
              { phone2: { contains: q } },
              { email: { contains: q } },
              { idNumber: { contains: q } },
            ],
          }
        : undefined,
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { contracts: true } },
      },
    });

    return NextResponse.json({ data: customers });
  } catch (error) {
    console.error('Error fetching customers:', error);
    return NextResponse.json(
      { error: 'فشل في جلب العملاء' },
      { status: 500 }
    );
  }
}

// POST /api/customers - Create customer
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validated = customerCreateSchema.parse(body);

    const customer = await db.customer.create({
      data: {
        name: validated.name,
        phone: validated.phone,
        phone2: validated.phone2 || null,
        email: validated.email || null,
        address: validated.address || null,
        idNumber: validated.idNumber || null,
        notes: validated.notes || null,
      },
    });

    return NextResponse.json({ data: customer }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'بيانات غير صالحة', details: error.issues },
        { status: 400 }
      );
    }
    console.error('Error creating customer:', error);
    return NextResponse.json(
      { error: 'فشل في إنشاء العميل' },
      { status: 500 }
    );
  }
}
