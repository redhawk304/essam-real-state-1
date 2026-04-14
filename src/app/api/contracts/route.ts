import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { z } from 'zod';

const contractCreateSchema = z.object({
  contractType: z.enum(['property', 'car']),
  propertyId: z.string().optional().nullable(),
  carId: z.string().optional().nullable(),
  customerId: z.string().min(1, 'العميل مطلوب'),
  ownerId: z.string().min(1, 'المالك مطلوب'),
  startDate: z.string().min(1, 'تاريخ البداية مطلوب'),
  endDate: z.string().min(1, 'تاريخ النهاية مطلوب'),
  monthlyAmount: z.number().min(0, 'المبلغ الشهري مطلوب'),
  currency: z.enum(['SYP', 'USD']).default('SYP'),
  depositAmount: z.number().min(0).default(0),
  depositCurrency: z.enum(['SYP', 'USD']).default('SYP'),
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

    // Validate that either propertyId or carId is set based on contractType
    if (validated.contractType === 'property' && !validated.propertyId) {
      return NextResponse.json(
        { error: 'يجب تحديد العقار لعقود العقارات' },
        { status: 400 }
      );
    }
    if (validated.contractType === 'car' && !validated.carId) {
      return NextResponse.json(
        { error: 'يجب تحديد السيارة لعقود السيارات' },
        { status: 400 }
      );
    }

    const contractNumber = `CTR-${Date.now()}`;

    const contract = await db.rentalContract.create({
      data: {
        contractNumber,
        contractType: validated.contractType,
        propertyId: validated.propertyId,
        carId: validated.carId,
        customerId: validated.customerId,
        ownerId: validated.ownerId,
        startDate: new Date(validated.startDate),
        endDate: new Date(validated.endDate),
        monthlyAmount: validated.monthlyAmount,
        currency: validated.currency,
        depositAmount: validated.depositAmount,
        depositCurrency: validated.depositCurrency,
        notes: validated.notes,
        status: validated.status,
      },
      include: {
        customer: { select: { id: true, name: true, phone: true } },
        owner: { select: { id: true, name: true, phone: true } },
        property: { select: { id: true, title: true } },
        car: { select: { id: true, title: true } },
      },
    });

    // Update item status to rented
    if (validated.propertyId) {
      await db.property.update({
        where: { id: validated.propertyId },
        data: { status: 'rented' },
      });
    }
    if (validated.carId) {
      await db.car.update({
        where: { id: validated.carId },
        data: { status: 'rented' },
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
