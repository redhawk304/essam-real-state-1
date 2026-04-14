import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { z } from 'zod';

const customerUpdateSchema = z.object({
  name: z.string().min(1).optional(),
  phone: z.string().min(1).optional(),
  phone2: z.string().optional().nullable(),
  email: z.string().email().optional().nullable().or(z.literal('')),
  address: z.string().optional().nullable(),
  idNumber: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

type RouteParams = { params: Promise<{ id: string }> };

// GET /api/customers/[id] - Get single customer
export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const customer = await db.customer.findUnique({
      where: { id },
      include: {
        contracts: {
          include: {
            owner: { select: { id: true, name: true } },
            property: { select: { id: true, title: true } },
            car: { select: { id: true, title: true } },
            payments: true,
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!customer) {
      return NextResponse.json({ error: 'العميل غير موجود' }, { status: 404 });
    }

    return NextResponse.json({ data: customer });
  } catch (error) {
    console.error('Error fetching customer:', error);
    return NextResponse.json({ error: 'فشل في جلب العميل' }, { status: 500 });
  }
}

// PUT /api/customers/[id] - Update customer
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();
    const validated = customerUpdateSchema.parse(body);

    const customer = await db.customer.update({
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

    return NextResponse.json({ data: customer });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'بيانات غير صالحة', details: error.issues },
        { status: 400 }
      );
    }
    if (error && typeof error === 'object' && 'code' in error && (error as { code: string }).code === 'P2025') {
      return NextResponse.json({ error: 'العميل غير موجود' }, { status: 404 });
    }
    console.error('Error updating customer:', error);
    return NextResponse.json({ error: 'فشل في تحديث العميل' }, { status: 500 });
  }
}

// DELETE /api/customers/[id] - Delete customer
export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const customer = await db.customer.findUnique({
      where: { id },
      include: {
        _count: { select: { contracts: true } },
      },
    });

    if (!customer) {
      return NextResponse.json({ error: 'العميل غير موجود' }, { status: 404 });
    }

    if (customer._count.contracts > 0) {
      return NextResponse.json(
        { error: 'لا يمكن حذف العميل لوجود عقود مرتبطة' },
        { status: 400 }
      );
    }

    await db.customer.delete({ where: { id } });

    return NextResponse.json({ message: 'تم حذف العميل بنجاح' });
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && (error as { code: string }).code === 'P2025') {
      return NextResponse.json({ error: 'العميل غير موجود' }, { status: 404 });
    }
    console.error('Error deleting customer:', error);
    return NextResponse.json({ error: 'فشل في حذف العميل' }, { status: 500 });
  }
}
