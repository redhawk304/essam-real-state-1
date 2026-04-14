import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { z } from 'zod';

const contractUpdateSchema = z.object({
  contractType: z.enum(['property', 'car']).optional(),
  propertyId: z.string().optional().nullable(),
  carId: z.string().optional().nullable(),
  customerId: z.string().min(1).optional(),
  ownerId: z.string().min(1).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  monthlyAmount: z.number().min(0).optional(),
  currency: z.enum(['SYP', 'USD']).optional(),
  depositAmount: z.number().min(0).optional(),
  depositCurrency: z.enum(['SYP', 'USD']).optional(),
  notes: z.string().optional().nullable(),
  status: z.enum(['active', 'expired', 'cancelled']).optional(),
});

type RouteParams = { params: Promise<{ id: string }> };

// GET /api/contracts/[id] - Get single contract
export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const contract = await db.rentalContract.findUnique({
      where: { id },
      include: {
        customer: true,
        owner: true,
        property: true,
        car: true,
        payments: { orderBy: { dueDate: 'asc' } },
        documents: true,
      },
    });

    if (!contract) {
      return NextResponse.json({ error: 'العقد غير موجود' }, { status: 404 });
    }

    return NextResponse.json({ data: contract });
  } catch (error) {
    console.error('Error fetching contract:', error);
    return NextResponse.json({ error: 'فشل في جلب العقد' }, { status: 500 });
  }
}

// PUT /api/contracts/[id] - Update contract
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();
    const validated = contractUpdateSchema.parse(body);

    const existingContract = await db.rentalContract.findUnique({
      where: { id },
    });

    if (!existingContract) {
      return NextResponse.json({ error: 'العقد غير موجود' }, { status: 404 });
    }

    // If status changes to cancelled or expired, update item status back
    if (validated.status && validated.status !== 'active' && existingContract.status === 'active') {
      if (existingContract.propertyId) {
        await db.property.update({
          where: { id: existingContract.propertyId },
          data: { status: 'available_for_rent' },
        });
      }
      if (existingContract.carId) {
        await db.car.update({
          where: { id: existingContract.carId },
          data: { status: 'available_for_rent' },
        });
      }
    }

    const contract = await db.rentalContract.update({
      where: { id },
      data: {
        ...(validated.contractType !== undefined && { contractType: validated.contractType }),
        ...(validated.propertyId !== undefined && { propertyId: validated.propertyId }),
        ...(validated.carId !== undefined && { carId: validated.carId }),
        ...(validated.customerId !== undefined && { customerId: validated.customerId }),
        ...(validated.ownerId !== undefined && { ownerId: validated.ownerId }),
        ...(validated.startDate !== undefined && { startDate: new Date(validated.startDate) }),
        ...(validated.endDate !== undefined && { endDate: new Date(validated.endDate) }),
        ...(validated.monthlyAmount !== undefined && { monthlyAmount: validated.monthlyAmount }),
        ...(validated.currency !== undefined && { currency: validated.currency }),
        ...(validated.depositAmount !== undefined && { depositAmount: validated.depositAmount }),
        ...(validated.depositCurrency !== undefined && { depositCurrency: validated.depositCurrency }),
        ...(validated.notes !== undefined && { notes: validated.notes }),
        ...(validated.status !== undefined && { status: validated.status }),
      },
      include: {
        customer: { select: { id: true, name: true, phone: true } },
        owner: { select: { id: true, name: true, phone: true } },
        property: { select: { id: true, title: true } },
        car: { select: { id: true, title: true } },
      },
    });

    return NextResponse.json({ data: contract });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'بيانات غير صالحة', details: error.issues },
        { status: 400 }
      );
    }
    if (error && typeof error === 'object' && 'code' in error && (error as { code: string }).code === 'P2025') {
      return NextResponse.json({ error: 'العقد غير موجود' }, { status: 404 });
    }
    console.error('Error updating contract:', error);
    return NextResponse.json({ error: 'فشل في تحديث العقد' }, { status: 500 });
  }
}

// DELETE /api/contracts/[id] - Delete contract
export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const contract = await db.rentalContract.findUnique({
      where: { id },
    });

    if (!contract) {
      return NextResponse.json({ error: 'العقد غير موجود' }, { status: 404 });
    }

    // If contract was active, update item status back
    if (contract.status === 'active') {
      if (contract.propertyId) {
        await db.property.update({
          where: { id: contract.propertyId },
          data: { status: 'available_for_rent' },
        });
      }
      if (contract.carId) {
        await db.car.update({
          where: { id: contract.carId },
          data: { status: 'available_for_rent' },
        });
      }
    }

    // Payments will cascade delete due to onDelete: Cascade
    await db.rentalContract.delete({ where: { id } });

    return NextResponse.json({ message: 'تم حذف العقد بنجاح' });
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && (error as { code: string }).code === 'P2025') {
      return NextResponse.json({ error: 'العقد غير موجود' }, { status: 404 });
    }
    console.error('Error deleting contract:', error);
    return NextResponse.json({ error: 'فشل في حذف العقد' }, { status: 500 });
  }
}
