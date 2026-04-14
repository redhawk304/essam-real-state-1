import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { z } from 'zod';

const carUpdateSchema = z.object({
  title: z.string().min(1).optional(),
  make: z.string().min(1).optional(),
  model: z.string().min(1).optional(),
  year: z.number().int().min(1900).max(2030).optional().nullable(),
  color: z.string().optional().nullable(),
  mileage: z.number().int().min(0).optional().nullable(),
  fuelType: z.enum(['petrol', 'diesel', 'electric', 'hybrid']).optional().nullable(),
  transmission: z.enum(['manual', 'automatic']).optional().nullable(),
  description: z.string().optional().nullable(),
  price: z.number().min(0).optional(),
  currency: z.enum(['SYP', 'USD']).optional(),
  status: z.enum(['available_for_rent', 'available_for_sale', 'rented', 'sold']).optional(),
  ownerId: z.string().min(1).optional(),
});

type RouteParams = { params: Promise<{ id: string }> };

// GET /api/cars/[id] - Get single car
export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const car = await db.car.findUnique({
      where: { id },
      include: {
        owner: true,
        contracts: {
          include: {
            customer: true,
            payments: true,
          },
          orderBy: { createdAt: 'desc' },
        },
        documents: true,
        media: true,
      },
    });

    if (!car) {
      return NextResponse.json({ error: 'السيارة غير موجودة' }, { status: 404 });
    }

    return NextResponse.json({ data: car });
  } catch (error) {
    console.error('Error fetching car:', error);
    return NextResponse.json({ error: 'فشل في جلب السيارة' }, { status: 500 });
  }
}

// PUT /api/cars/[id] - Update car
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();
    const validated = carUpdateSchema.parse(body);

    const car = await db.car.update({
      where: { id },
      data: {
        ...(validated.title !== undefined && { title: validated.title }),
        ...(validated.make !== undefined && { make: validated.make }),
        ...(validated.model !== undefined && { model: validated.model }),
        ...(validated.year !== undefined && { year: validated.year }),
        ...(validated.color !== undefined && { color: validated.color }),
        ...(validated.mileage !== undefined && { mileage: validated.mileage }),
        ...(validated.fuelType !== undefined && { fuelType: validated.fuelType }),
        ...(validated.transmission !== undefined && { transmission: validated.transmission }),
        ...(validated.description !== undefined && { description: validated.description }),
        ...(validated.price !== undefined && { price: validated.price }),
        ...(validated.currency !== undefined && { currency: validated.currency }),
        ...(validated.status !== undefined && { status: validated.status }),
        ...(validated.ownerId !== undefined && { ownerId: validated.ownerId }),
      },
      include: {
        owner: { select: { id: true, name: true, phone: true } },
      },
    });

    return NextResponse.json({ data: car });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'بيانات غير صالحة', details: error.issues },
        { status: 400 }
      );
    }
    if (error && typeof error === 'object' && 'code' in error && (error as { code: string }).code === 'P2025') {
      return NextResponse.json({ error: 'السيارة غير موجودة' }, { status: 404 });
    }
    console.error('Error updating car:', error);
    return NextResponse.json({ error: 'فشل في تحديث السيارة' }, { status: 500 });
  }
}

// DELETE /api/cars/[id] - Delete car
export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const car = await db.car.findUnique({
      where: { id },
      include: {
        _count: { select: { contracts: true } },
      },
    });

    if (!car) {
      return NextResponse.json({ error: 'السيارة غير موجودة' }, { status: 404 });
    }

    if (car._count.contracts > 0) {
      return NextResponse.json(
        { error: 'لا يمكن حذف السيارة لوجود عقود مرتبطة' },
        { status: 400 }
      );
    }

    await db.car.delete({ where: { id } });

    return NextResponse.json({ message: 'تم حذف السيارة بنجاح' });
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && (error as { code: string }).code === 'P2025') {
      return NextResponse.json({ error: 'السيارة غير موجودة' }, { status: 404 });
    }
    console.error('Error deleting car:', error);
    return NextResponse.json({ error: 'فشل في حذف السيارة' }, { status: 500 });
  }
}
