import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { z } from 'zod';

const carCreateSchema = z.object({
  title: z.string().min(1, 'عنوان السيارة مطلوب'),
  make: z.string().min(1, 'الماركة مطلوبة'),
  model: z.string().min(1, 'الموديل مطلوب'),
  year: z.number().int().min(1900).max(2030).optional().nullable(),
  color: z.string().optional().nullable(),
  mileage: z.number().int().min(0).optional().nullable(),
  fuelType: z.enum(['petrol', 'diesel', 'electric', 'hybrid']).optional().nullable(),
  transmission: z.enum(['manual', 'automatic']).optional().nullable(),
  description: z.string().optional().nullable(),
  price: z.number().min(0, 'السعر مطلوب'),
  currency: z.enum(['SYP', 'USD']).default('SYP'),
  status: z.enum(['available_for_rent', 'available_for_sale', 'rented', 'sold']).default('available_for_rent'),
  ownerId: z.string().min(1, 'المالك مطلوب'),
});

// GET /api/cars - List cars
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const make = searchParams.get('make');
    const ownerId = searchParams.get('ownerId');
    const q = searchParams.get('q')?.trim();

    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (make) where.make = { contains: make };
    if (ownerId) where.ownerId = ownerId;
    if (q) {
      (where as Record<string, unknown>).OR = [
        { title: { contains: q } },
        { make: { contains: q } },
        { model: { contains: q } },
        { description: { contains: q } },
      ];
    }

    const cars = await db.car.findMany({
      where: Object.keys(where).length > 0 ? where : undefined,
      orderBy: { createdAt: 'desc' },
      include: {
        owner: { select: { id: true, name: true, phone: true } },
        media: true,
        _count: { select: { contracts: true, documents: true } },
      },
    });

    return NextResponse.json({ data: cars });
  } catch (error) {
    console.error('Error fetching cars:', error);
    return NextResponse.json(
      { error: 'فشل في جلب السيارات' },
      { status: 500 }
    );
  }
}

// POST /api/cars - Create car
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validated = carCreateSchema.parse(body);

    const car = await db.car.create({
      data: {
        title: validated.title,
        make: validated.make,
        model: validated.model,
        year: validated.year,
        color: validated.color,
        mileage: validated.mileage,
        fuelType: validated.fuelType,
        transmission: validated.transmission,
        description: validated.description,
        price: validated.price,
        currency: validated.currency,
        status: validated.status,
        ownerId: validated.ownerId,
      },
      include: {
        owner: { select: { id: true, name: true, phone: true } },
      },
    });

    return NextResponse.json({ data: car }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'بيانات غير صالحة', details: error.issues },
        { status: 400 }
      );
    }
    if (error && typeof error === 'object' && 'code' in error && (error as { code: string }).code === 'P2003') {
      return NextResponse.json({ error: 'المالك غير موجود' }, { status: 400 });
    }
    console.error('Error creating car:', error);
    return NextResponse.json(
      { error: 'فشل في إنشاء السيارة' },
      { status: 500 }
    );
  }
}
