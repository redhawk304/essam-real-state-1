import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { z } from 'zod';

const commissionUpdateSchema = z.object({
  brokerId: z.string().min(1).optional(),
  entityType: z.enum(['property', 'car']).optional(),
  entityId: z.string().min(1).optional(),
  customerId: z.string().optional().nullable(),
  ownerId: z.string().optional().nullable(),
  processType: z.enum(['sell', 'rent']).optional(),
  totalAmount: z.number().min(0).optional(),
  commissionRate: z.number().min(0).optional(),
  commissionAmount: z.number().min(0).optional(),
  currency: z.enum(['SYP', 'USD']).optional(),
  status: z.enum(['pending', 'paid', 'cancelled']).optional(),
  date: z.string().optional(),
  notes: z.string().optional().nullable(),
});

type RouteParams = { params: Promise<{ id: string }> };

// GET /api/commissions/[id] - Get single commission
export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const commission = await db.commission.findUnique({
      where: { id },
      include: {
        broker: { select: { id: true, name: true } },
      },
    });

    if (!commission) {
      return NextResponse.json({ error: 'العمولة غير موجودة' }, { status: 404 });
    }

    // Enrich with customer and owner names
    const customerName = commission.customerId
      ? (await db.customer.findUnique({ where: { id: commission.customerId }, select: { name: true } }))?.name || null
      : null;
    const ownerName = commission.ownerId
      ? (await db.owner.findUnique({ where: { id: commission.ownerId }, select: { name: true } }))?.name || null
      : null;

    return NextResponse.json({ data: { ...commission, customerName, ownerName } });
  } catch (error) {
    console.error('Error fetching commission:', error);
    return NextResponse.json({ error: 'فشل في جلب العمولة' }, { status: 500 });
  }
}

// PUT /api/commissions/[id] - Update commission
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();
    const validated = commissionUpdateSchema.parse(body);

    const commission = await db.commission.update({
      where: { id },
      data: {
        ...(validated.brokerId !== undefined && { brokerId: validated.brokerId }),
        ...(validated.entityType !== undefined && { entityType: validated.entityType }),
        ...(validated.entityId !== undefined && { entityId: validated.entityId }),
        ...(validated.customerId !== undefined && { customerId: validated.customerId }),
        ...(validated.ownerId !== undefined && { ownerId: validated.ownerId }),
        ...(validated.processType !== undefined && { processType: validated.processType }),
        ...(validated.totalAmount !== undefined && { totalAmount: validated.totalAmount }),
        ...(validated.commissionRate !== undefined && { commissionRate: validated.commissionRate }),
        ...(validated.commissionAmount !== undefined && { commissionAmount: validated.commissionAmount }),
        ...(validated.currency !== undefined && { currency: validated.currency }),
        ...(validated.status !== undefined && { status: validated.status }),
        ...(validated.date !== undefined && { date: new Date(validated.date) }),
        ...(validated.notes !== undefined && { notes: validated.notes }),
      },
      include: {
        broker: { select: { id: true, name: true } },
      },
    });

    // Enrich
    const customerName = commission.customerId
      ? (await db.customer.findUnique({ where: { id: commission.customerId }, select: { name: true } }))?.name || null
      : null;
    const ownerName = commission.ownerId
      ? (await db.owner.findUnique({ where: { id: commission.ownerId }, select: { name: true } }))?.name || null
      : null;

    return NextResponse.json({ data: { ...commission, customerName, ownerName } });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'بيانات غير صالحة', details: error.issues },
        { status: 400 }
      );
    }
    if (error && typeof error === 'object' && 'code' in error && (error as { code: string }).code === 'P2025') {
      return NextResponse.json({ error: 'العمولة غير موجودة' }, { status: 404 });
    }
    console.error('Error updating commission:', error);
    return NextResponse.json({ error: 'فشل في تحديث العمولة' }, { status: 500 });
  }
}

// DELETE /api/commissions/[id] - Delete commission
export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    await db.commission.delete({ where: { id } });

    return NextResponse.json({ message: 'تم حذف العمولة بنجاح' });
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && (error as { code: string }).code === 'P2025') {
      return NextResponse.json({ error: 'العمولة غير موجودة' }, { status: 404 });
    }
    console.error('Error deleting commission:', error);
    return NextResponse.json({ error: 'فشل في حذف العمولة' }, { status: 500 });
  }
}
