import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { z } from 'zod';

const brokerUpdateSchema = z.object({
  name: z.string().min(1).optional(),
  phone: z.string().min(1).optional(),
  phone2: z.string().optional().nullable(),
  email: z.string().email().optional().nullable().or(z.literal('')),
  address: z.string().optional().nullable(),
  idNumber: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  defaultCommissionRate: z.number().min(0).optional(),
  status: z.enum(['active', 'inactive']).optional(),
});

type RouteParams = { params: Promise<{ id: string }> };

// GET /api/brokers/[id] - Get broker with commissions and related names
export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const broker = await db.broker.findUnique({
      where: { id },
      include: {
        commissions: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!broker) {
      return NextResponse.json({ error: 'الوسيط غير موجود' }, { status: 404 });
    }

    // Enrich commissions with customer and owner names
    const customerIds = [...new Set(broker.commissions.map(c => c.customerId).filter((id): id is string => !!id))];
    const ownerIds = [...new Set(broker.commissions.map(c => c.ownerId).filter((id): id is string => !!id))];
    const [customers, owners] = await Promise.all([
      customerIds.length > 0 ? db.customer.findMany({ where: { id: { in: customerIds } }, select: { id: true, name: true } }) : [],
      ownerIds.length > 0 ? db.owner.findMany({ where: { id: { in: ownerIds } }, select: { id: true, name: true } }) : [],
    ]);
    const customerMap = Object.fromEntries(customers.map(c => [c.id, c.name]));
    const ownerMap = Object.fromEntries(owners.map(o => [o.id, o.name]));

    const enrichedBroker = {
      ...broker,
      commissions: broker.commissions.map(c => ({
        ...c,
        customerName: c.customerId ? customerMap[c.customerId] || null : null,
        ownerName: c.ownerId ? ownerMap[c.ownerId] || null : null,
      })),
    };

    return NextResponse.json({ data: enrichedBroker });
  } catch (error) {
    console.error('Error fetching broker:', error);
    return NextResponse.json({ error: 'فشل في جلب الوسيط' }, { status: 500 });
  }
}

// PUT /api/brokers/[id] - Update broker
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();
    const validated = brokerUpdateSchema.parse(body);

    const broker = await db.broker.update({
      where: { id },
      data: {
        ...(validated.name !== undefined && { name: validated.name }),
        ...(validated.phone !== undefined && { phone: validated.phone }),
        ...(validated.phone2 !== undefined && { phone2: validated.phone2 }),
        ...(validated.email !== undefined && { email: validated.email === '' ? null : validated.email }),
        ...(validated.address !== undefined && { address: validated.address }),
        ...(validated.idNumber !== undefined && { idNumber: validated.idNumber }),
        ...(validated.notes !== undefined && { notes: validated.notes }),
        ...(validated.defaultCommissionRate !== undefined && { defaultCommissionRate: validated.defaultCommissionRate }),
        ...(validated.status !== undefined && { status: validated.status }),
      },
    });

    return NextResponse.json({ data: broker });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'بيانات غير صالحة', details: error.issues },
        { status: 400 }
      );
    }
    if (error && typeof error === 'object' && 'code' in error && (error as { code: string }).code === 'P2025') {
      return NextResponse.json({ error: 'الوسيط غير موجود' }, { status: 404 });
    }
    console.error('Error updating broker:', error);
    return NextResponse.json({ error: 'فشل في تحديث الوسيط' }, { status: 500 });
  }
}

// DELETE /api/brokers/[id] - Delete broker
export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const broker = await db.broker.findUnique({
      where: { id },
      include: {
        _count: { select: { commissions: true } },
      },
    });

    if (!broker) {
      return NextResponse.json({ error: 'الوسيط غير موجود' }, { status: 404 });
    }

    if (broker._count.commissions > 0) {
      return NextResponse.json(
        { error: 'لا يمكن حذف الوسيط لوجود عمولات مرتبطة' },
        { status: 400 }
      );
    }

    await db.broker.delete({ where: { id } });

    return NextResponse.json({ message: 'تم حذف الوسيط بنجاح' });
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && (error as { code: string }).code === 'P2025') {
      return NextResponse.json({ error: 'الوسيط غير موجود' }, { status: 404 });
    }
    console.error('Error deleting broker:', error);
    return NextResponse.json({ error: 'فشل في حذف الوسيط' }, { status: 500 });
  }
}
