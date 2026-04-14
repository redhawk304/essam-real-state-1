import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { z } from 'zod';

const ownerUpdateSchema = z.object({
  name: z.string().min(1, 'الاسم مطلوب').optional(),
  phone: z.string().min(1, 'رقم الهاتف مطلوب').optional(),
  phone2: z.string().optional().nullable(),
  email: z.string().email('بريد إلكتروني غير صالح').optional().nullable().or(z.literal('')),
  address: z.string().optional().nullable(),
  idNumber: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

type RouteParams = { params: Promise<{ id: string }> };

// GET /api/owners/[id] - Get single owner
export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const owner = await db.owner.findUnique({
      where: { id },
      include: {
        properties: true,
        cars: true,
        contracts: {
          include: {
            customer: true,
            property: true,
            car: true,
          },
        },
        _count: {
          select: { properties: true, cars: true, contracts: true },
        },
      },
    });

    if (!owner) {
      return NextResponse.json({ error: 'المالك غير موجود' }, { status: 404 });
    }

    return NextResponse.json({ data: owner });
  } catch (error) {
    console.error('Error fetching owner:', error);
    return NextResponse.json({ error: 'فشل في جلب المالك' }, { status: 500 });
  }
}

// PUT /api/owners/[id] - Update owner
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();
    const validated = ownerUpdateSchema.parse(body);

    const owner = await db.owner.update({
      where: { id },
      data: {
        ...(validated.name !== undefined && { name: validated.name }),
        ...(validated.phone !== undefined && { phone: validated.phone }),
        ...(validated.phone2 !== undefined && { phone2: validated.phone2 }),
        ...(validated.email !== undefined && { email: validated.email === '' ? null : validated.email }),
        ...(validated.address !== undefined && { address: validated.address }),
        ...(validated.idNumber !== undefined && { idNumber: validated.idNumber }),
        ...(validated.notes !== undefined && { notes: validated.notes }),
      },
    });

    return NextResponse.json({ data: owner });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'بيانات غير صالحة', details: error.issues },
        { status: 400 }
      );
    }
    if (error && typeof error === 'object' && 'code' in error && (error as { code: string }).code === 'P2025') {
      return NextResponse.json({ error: 'المالك غير موجود' }, { status: 404 });
    }
    console.error('Error updating owner:', error);
    return NextResponse.json({ error: 'فشل في تحديث المالك' }, { status: 500 });
  }
}

// DELETE /api/owners/[id] - Delete owner
export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    // Check if owner has related records
    const owner = await db.owner.findUnique({
      where: { id },
      include: {
        _count: {
          select: { properties: true, cars: true, contracts: true },
        },
      },
    });

    if (!owner) {
      return NextResponse.json({ error: 'المالك غير موجود' }, { status: 404 });
    }

    if (owner._count.properties > 0 || owner._count.cars > 0 || owner._count.contracts > 0) {
      return NextResponse.json(
        { error: 'لا يمكن حذف المالك لوجود سجلات مرتبطة به' },
        { status: 400 }
      );
    }

    await db.owner.delete({ where: { id } });

    return NextResponse.json({ message: 'تم حذف المالك بنجاح' });
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && (error as { code: string }).code === 'P2025') {
      return NextResponse.json({ error: 'المالك غير موجود' }, { status: 404 });
    }
    console.error('Error deleting owner:', error);
    return NextResponse.json({ error: 'فشل في حذف المالك' }, { status: 500 });
  }
}
