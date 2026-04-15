import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { z } from 'zod';

const contractUpdateSchema = z.object({
  contractType: z.enum(['sell', 'buy', 'rent']).optional(),
  propertyId: z.string().optional().nullable(),
  carId: z.string().optional().nullable(),
  customerId: z.string().min(1).optional(),
  ownerId: z.string().min(1).optional(),
  contractDate: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  monthlyAmount: z.number().min(0).optional(),
  currency: z.enum(['SYP', 'USD']).optional(),
  depositAmount: z.number().min(0).optional(),
  depositCurrency: z.enum(['SYP', 'USD']).optional(),
  totalPrice: z.number().min(0).optional(),
  totalPriceCurrency: z.enum(['SYP', 'USD']).optional(),
  brokerId: z.string().optional().nullable(),
  commissionRate: z.number().min(0).optional().nullable(),
  commissionAmount: z.number().min(0).optional().nullable(),
  commissionCurrency: z.enum(['SYP', 'USD']).optional(),
  agentId: z.string().optional().nullable(),
  agentCommissionRate: z.number().min(0).optional().nullable(),
  agentCommissionAmount: z.number().min(0).optional().nullable(),
  agentCommissionCurrency: z.enum(['SYP', 'USD']).optional(),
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
        broker: { select: { id: true, name: true, phone: true, defaultCommissionRate: true } },
        agent: { select: { id: true, name: true, phone: true, defaultCommissionRate: true } },
        property: true,
        car: true,
        payments: { orderBy: { dueDate: 'asc' } },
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

    // If status changes to cancelled or expired, revert item status
    if (validated.status && validated.status !== 'active' && existingContract.status === 'active') {
      // Determine correct revert status based on original contract type
      const revertStatus = existingContract.contractType === 'rent'
        ? 'available_for_rent'
        : 'available_for_sale';

      if (existingContract.propertyId) {
        await db.property.update({
          where: { id: existingContract.propertyId },
          data: { status: revertStatus },
        });
      }
      if (existingContract.carId) {
        await db.car.update({
          where: { id: existingContract.carId },
          data: { status: revertStatus },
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
        ...(validated.contractDate !== undefined && { contractDate: validated.contractDate ? new Date(validated.contractDate) : null }),
        ...(validated.startDate !== undefined && { startDate: validated.startDate ? new Date(validated.startDate) : null }),
        ...(validated.endDate !== undefined && { endDate: validated.endDate ? new Date(validated.endDate) : null }),
        ...(validated.monthlyAmount !== undefined && { monthlyAmount: validated.monthlyAmount }),
        ...(validated.currency !== undefined && { currency: validated.currency }),
        ...(validated.depositAmount !== undefined && { depositAmount: validated.depositAmount }),
        ...(validated.depositCurrency !== undefined && { depositCurrency: validated.depositCurrency }),
        ...(validated.totalPrice !== undefined && { totalPrice: validated.totalPrice }),
        ...(validated.totalPriceCurrency !== undefined && { totalPriceCurrency: validated.totalPriceCurrency }),
        ...(validated.brokerId !== undefined && { brokerId: validated.brokerId }),
        ...(validated.commissionRate !== undefined && { commissionRate: validated.commissionRate }),
        ...(validated.commissionAmount !== undefined && { commissionAmount: validated.commissionAmount }),
        ...(validated.commissionCurrency !== undefined && { commissionCurrency: validated.commissionCurrency }),
        ...(validated.agentId !== undefined && { agentId: validated.agentId }),
        ...(validated.agentCommissionRate !== undefined && { agentCommissionRate: validated.agentCommissionRate }),
        ...(validated.agentCommissionAmount !== undefined && { agentCommissionAmount: validated.agentCommissionAmount }),
        ...(validated.agentCommissionCurrency !== undefined && { agentCommissionCurrency: validated.agentCommissionCurrency }),
        ...(validated.notes !== undefined && { notes: validated.notes }),
        ...(validated.status !== undefined && { status: validated.status }),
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

    // If contract was active, revert item status based on contract type
    if (contract.status === 'active') {
      const revertStatus = contract.contractType === 'rent'
        ? 'available_for_rent'
        : 'available_for_sale';

      if (contract.propertyId) {
        await db.property.update({
          where: { id: contract.propertyId },
          data: { status: revertStatus },
        });
      }
      if (contract.carId) {
        await db.car.update({
          where: { id: contract.carId },
          data: { status: revertStatus },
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
