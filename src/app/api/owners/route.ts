import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { z } from 'zod';

const ownerCreateSchema = z.object({
  name: z.string().min(1, 'الاسم مطلوب'),
  phone: z.string().min(1, 'رقم الهاتف مطلوب'),
  phone2: z.string().optional(),
  email: z.string().email('بريد إلكتروني غير صالح').optional().or(z.literal('')),
  address: z.string().optional(),
  idNumber: z.string().optional(),
  notes: z.string().optional(),
});

const ownerUpdateSchema = ownerCreateSchema.partial();

// GET /api/owners - List owners
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q')?.trim();

    const owners = await db.owner.findMany({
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
        _count: {
          select: { properties: true, cars: true, contracts: true, documents: true },
        },
      },
    });

    return NextResponse.json({ data: owners });
  } catch (error) {
    console.error('Error fetching owners:', error);
    return NextResponse.json(
      { error: 'فشل في جلب الملاك' },
      { status: 500 }
    );
  }
}

// POST /api/owners - Create owner
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validated = ownerCreateSchema.parse(body);

    const owner = await db.owner.create({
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

    return NextResponse.json({ data: owner }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'بيانات غير صالحة', details: error.issues },
        { status: 400 }
      );
    }
    console.error('Error creating owner:', error);
    return NextResponse.json(
      { error: 'فشل في إنشاء المالك' },
      { status: 500 }
    );
  }
}
