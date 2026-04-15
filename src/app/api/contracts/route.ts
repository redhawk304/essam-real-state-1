import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { z } from 'zod';

const contractCreateSchema = z.object({
  contractType: z.enum(['sell', 'buy', 'rent']),
  propertyId: z.string().optional().nullable(),
  carId: z.string().optional().nullable(),
  customerId: z.string().min(1, 'العميل مطلوب'),
  ownerId: z.string().min(1, 'المالك مطلوب'),
  contractDate: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  monthlyAmount: z.number().min(0).optional(),
  currency: z.enum(['SYP', 'USD']).default('SYP'),
  depositAmount: z.number().min(0).default(0),
  depositCurrency: z.enum(['SYP', 'USD']).default('SYP'),
  totalPrice: z.number().min(0).optional(),
  totalPriceCurrency: z.enum(['SYP', 'USD']).default('SYP'),
  brokerId: z.string().optional().nullable(),
  commissionRate: z.number().min(0).optional().nullable(),
  commissionAmount: z.number().min(0).optional().nullable(),
  commissionCurrency: z.enum(['SYP', 'USD']).optional().default('SYP'),
  agentId: z.string().optional().nullable(),
  agentCommissionRate: z.number().min(0).optional().nullable(),
  agentCommissionAmount: z.number().min(0).optional().nullable(),
  agentCommissionCurrency: z.enum(['SYP', 'USD']).optional().default('SYP'),
  notes: z.string().optional().nullable(),
  status: z.enum(['active', 'expired', 'cancelled']).default('active'),
});

// GET /api/contracts - List contracts
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const contractType = searchParams.get('contractType');
    const customerId = searchParams.get('customerId');

    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (contractType) where.contractType = contractType;
    if (customerId) where.customerId = customerId;

    const contracts = await db.rentalContract.findMany({
      where: Object.keys(where).length > 0 ? where : undefined,
      orderBy: { createdAt: 'desc' },
      include: {
        customer: { select: { id: true, name: true, phone: true } },
        owner: { select: { id: true, name: true, phone: true } },
        broker: { select: { id: true, name: true, phone: true, defaultCommissionRate: true } },
        agent: { select: { id: true, name: true, phone: true, defaultCommissionRate: true } },
        property: { select: { id: true, title: true, propertyType: true } },
        car: { select: { id: true, title: true, make: true, model: true } },
        payments: { orderBy: { dueDate: 'asc' } },
      },
    });

    return NextResponse.json({ data: contracts });
  } catch (error) {
    console.error('Error fetching contracts:', error);
    return NextResponse.json(
      { error: 'فشل في جلب العقود' },
      { status: 500 }
    );
  }
}

// POST /api/contracts - Create contract
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validated = contractCreateSchema.parse(body);

    // Conditional validation based on contract type
    if (validated.contractType === 'rent') {
      if (!validated.startDate) {
        return NextResponse.json({ error: 'تاريخ البداية مطلوب لعقود الإيجار' }, { status: 400 });
      }
      if (!validated.endDate) {
        return NextResponse.json({ error: 'تاريخ النهاية مطلوب لعقود الإيجار' }, { status: 400 });
      }
      if (validated.monthlyAmount === undefined || validated.monthlyAmount === null) {
        return NextResponse.json({ error: 'المبلغ الشهري مطلوب لعقود الإيجار' }, { status: 400 });
      }
    } else {
      // sell or buy
      if (!validated.contractDate) {
        return NextResponse.json({ error: 'تاريخ العقد مطلوب' }, { status: 400 });
      }
      if (validated.totalPrice === undefined || validated.totalPrice === null) {
        return NextResponse.json({ error: 'السعر الإجمالي مطلوب' }, { status: 400 });
      }
    }

    // Validate that either propertyId or carId is set
    if (!validated.propertyId && !validated.carId) {
      return NextResponse.json(
        { error: 'يجب تحديد العقار أو السيارة' },
        { status: 400 }
      );
    }

    const contractNumber = `CTR-${Date.now()}`;

    // Determine item status based on contract type
    const newItemStatus = (validated.contractType === 'rent') ? 'rented' : 'sold';

    const contract = await db.rentalContract.create({
      data: {
        contractNumber,
        contractType: validated.contractType,
        propertyId: validated.propertyId,
        carId: validated.carId,
        customerId: validated.customerId,
        ownerId: validated.ownerId,
        brokerId: validated.brokerId || null,
        agentId: validated.agentId || null,
        contractDate: validated.contractDate ? new Date(validated.contractDate) : null,
        startDate: validated.startDate ? new Date(validated.startDate) : null,
        endDate: validated.endDate ? new Date(validated.endDate) : null,
        monthlyAmount: validated.monthlyAmount ?? null,
        currency: validated.currency,
        depositAmount: validated.depositAmount,
        depositCurrency: validated.depositCurrency,
        totalPrice: validated.totalPrice ?? null,
        totalPriceCurrency: validated.totalPriceCurrency,
        commissionRate: validated.commissionRate ?? null,
        commissionAmount: validated.commissionAmount ?? null,
        commissionCurrency: validated.commissionCurrency,
        agentCommissionRate: validated.agentCommissionRate ?? null,
        agentCommissionAmount: validated.agentCommissionAmount ?? null,
        agentCommissionCurrency: validated.agentCommissionCurrency,
        notes: validated.notes,
        status: validated.status,
      },
      include: {
        customer: { select: { id: true, name: true, phone: true } },
        owner: { select: { id: true, name: true, phone: true } },
        broker: { select: { id: true, name: true, phone: true, defaultCommissionRate: true } },
        agent: { select: { id: true, name: true, phone: true, defaultCommissionRate: true } },
        property: { select: { id: true, title: true } },
        car: { select: { id: true, title: true } },
      },
    });

    // Update item status
    if (validated.propertyId) {
      await db.property.update({
        where: { id: validated.propertyId },
        data: { status: newItemStatus },
      });
    }
    if (validated.carId) {
      await db.car.update({
        where: { id: validated.carId },
        data: { status: newItemStatus },
      });
    }

    return NextResponse.json({ data: contract }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'بيانات غير صالحة', details: error.issues },
        { status: 400 }
      );
    }
    console.error('Error creating contract:', error);
    return NextResponse.json(
      { error: 'فشل في إنشاء العقد' },
      { status: 500 }
    );
  }
}
