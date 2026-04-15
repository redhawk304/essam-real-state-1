import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { z } from 'zod';

const commissionCreateSchema = z.object({
  brokerId: z.string().min(1, 'الوسيط مطلوب'),
  entityType: z.enum(['property', 'car'], { message: 'نوع الكيان غير صالح' }),
  entityId: z.string().min(1, 'معرف الكيان مطلوب'),
  customerId: z.string().optional(),
  ownerId: z.string().optional(),
  processType: z.enum(['sell', 'rent'], { message: 'نوع العملية غير صالح' }),
  totalAmount: z.number().min(0, 'المبلغ الإجمالي مطلوب'),
  commissionRate: z.number().min(0).optional(),
  commissionAmount: z.number().min(0, 'مبلغ العمولة مطلوب'),
  currency: z.enum(['SYP', 'USD']).default('SYP'),
  status: z.enum(['pending', 'paid', 'cancelled']).default('pending'),
  date: z.string().optional(),
  notes: z.string().optional(),
});

// GET /api/commissions - List commissions
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const brokerId = searchParams.get('brokerId');
    const status = searchParams.get('status');
    const processType = searchParams.get('processType');
    const entityType = searchParams.get('entityType');
    const fromDate = searchParams.get('fromDate');
    const toDate = searchParams.get('toDate');

    const where: Record<string, unknown> = {};
    if (brokerId) where.brokerId = brokerId;
    if (status) where.status = status;
    if (processType) where.processType = processType;
    if (entityType) where.entityType = entityType;
    if (fromDate || toDate) {
      const dateFilter: Record<string, unknown> = {};
      if (fromDate) dateFilter.gte = new Date(fromDate);
      if (toDate) dateFilter.lte = new Date(toDate);
      where.date = dateFilter;
    }

    const commissions = await db.commission.findMany({
      where: Object.keys(where).length > 0 ? where : undefined,
      orderBy: { createdAt: 'desc' },
      include: {
        broker: { select: { id: true, name: true } },
      },
    });

    // Enrich with customer and owner names
    const customerIds = [...new Set(commissions.map(c => c.customerId).filter((id): id is string => !!id))];
    const ownerIds = [...new Set(commissions.map(c => c.ownerId).filter((id): id is string => !!id))];
    const [customers, owners] = await Promise.all([
      customerIds.length > 0 ? db.customer.findMany({ where: { id: { in: customerIds } }, select: { id: true, name: true } }) : [],
      ownerIds.length > 0 ? db.owner.findMany({ where: { id: { in: ownerIds } }, select: { id: true, name: true } }) : [],
    ]);
    const customerMap = Object.fromEntries(customers.map(c => [c.id, c.name]));
    const ownerMap = Object.fromEntries(owners.map(o => [o.id, o.name]));

    const enriched = commissions.map(c => ({
      ...c,
      customerName: c.customerId ? customerMap[c.customerId] || null : null,
      ownerName: c.ownerId ? ownerMap[c.ownerId] || null : null,
    }));

    return NextResponse.json({ data: enriched });
  } catch (error) {
    console.error('Error fetching commissions:', error);
    return NextResponse.json(
      { error: 'فشل في جلب العمولات' },
      { status: 500 }
    );
  }
}

// POST /api/commissions - Create commission
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validated = commissionCreateSchema.parse(body);

    // Get broker's default commission rate if not provided
    let commissionRate = validated.commissionRate;
    if (commissionRate === undefined) {
      const broker = await db.broker.findUnique({
        where: { id: validated.brokerId },
        select: { defaultCommissionRate: true },
      });
      commissionRate = broker?.defaultCommissionRate ?? 2.5;
    }

    const commission = await db.commission.create({
      data: {
        brokerId: validated.brokerId,
        entityType: validated.entityType,
        entityId: validated.entityId,
        customerId: validated.customerId || null,
        ownerId: validated.ownerId || null,
        processType: validated.processType,
        totalAmount: validated.totalAmount,
        commissionRate,
        commissionAmount: validated.commissionAmount,
        currency: validated.currency,
        status: validated.status,
        date: validated.date ? new Date(validated.date) : new Date(),
        notes: validated.notes || null,
      },
      include: {
        broker: { select: { id: true, name: true } },
      },
    });

    const customerName = validated.customerId
      ? (await db.customer.findUnique({ where: { id: validated.customerId }, select: { name: true } }))?.name || null
      : null;
    const ownerName = validated.ownerId
      ? (await db.owner.findUnique({ where: { id: validated.ownerId }, select: { name: true } }))?.name || null
      : null;

    return NextResponse.json({ data: { ...commission, customerName, ownerName } }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'بيانات غير صالحة', details: error.issues },
        { status: 400 }
      );
    }
    console.error('Error creating commission:', error);
    return NextResponse.json(
      { error: 'فشل في إنشاء العمولة' },
      { status: 500 }
    );
  }
}
