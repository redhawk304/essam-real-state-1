import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { z } from 'zod';

const agentUpdateSchema = z.object({
  name: z.string().min(1).optional(),
  phone: z.string().min(1).optional(),
  phone2: z.string().optional().nullable(),
  email: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  idNumber: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  defaultCommissionRate: z.number().min(0).max(100).optional(),
  defaultCommissionAmount: z.number().min(0).optional().nullable(),
  defaultCommissionCurrency: z.string().optional(),
  status: z.enum(['active', 'inactive']).optional(),
});

type RouteParams = { params: Promise<{ id: string }> };

// GET /api/agents/[id] - Get single agent
export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const agent = await db.agent.findUnique({
      where: { id },
      include: {
        _count: {
          select: { contracts: true },
        },
        contracts: {
          orderBy: { createdAt: 'desc' },
          take: 20,
          include: {
            customer: { select: { id: true, name: true, phone: true } },
            owner: { select: { id: true, name: true } },
            property: { select: { id: true, title: true } },
            car: { select: { id: true, title: true } },
          },
        },
      },
    });

    if (!agent) {
      return NextResponse.json({ error: 'المندوب غير موجود' }, { status: 404 });
    }

    return NextResponse.json({ data: agent });
  } catch (error) {
    console.error('Error fetching agent:', error);
    return NextResponse.json({ error: 'فشل في جلب المندوب' }, { status: 500 });
  }
}

// PUT /api/agents/[id] - Update agent
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();
    const validated = agentUpdateSchema.parse(body);

    const agent = await db.agent.update({
      where: { id },
      data: {
        ...(validated.name !== undefined && { name: validated.name }),
        ...(validated.phone !== undefined && { phone: validated.phone }),
        ...(validated.phone2 !== undefined && { phone2: validated.phone2 }),
        ...(validated.email !== undefined && { email: validated.email }),
        ...(validated.address !== undefined && { address: validated.address }),
        ...(validated.idNumber !== undefined && { idNumber: validated.idNumber }),
        ...(validated.notes !== undefined && { notes: validated.notes }),
        ...(validated.defaultCommissionRate !== undefined && { defaultCommissionRate: validated.defaultCommissionRate }),
        ...(validated.defaultCommissionAmount !== undefined && { defaultCommissionAmount: validated.defaultCommissionAmount ?? null }),
        ...(validated.defaultCommissionCurrency !== undefined && { defaultCommissionCurrency: validated.defaultCommissionCurrency }),
        ...(validated.status !== undefined && { status: validated.status }),
      },
      include: {
        _count: {
          select: { contracts: true },
        },
      },
    });

    return NextResponse.json({ data: agent });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'بيانات غير صالحة', details: error.issues },
        { status: 400 }
      );
    }
    if (error && typeof error === 'object' && 'code' in error && (error as { code: string }).code === 'P2025') {
      return NextResponse.json({ error: 'المندوب غير موجود' }, { status: 404 });
    }
    console.error('Error updating agent:', error);
    return NextResponse.json({ error: 'فشل في تحديث المندوب' }, { status: 500 });
  }
}

// DELETE /api/agents/[id] - Delete agent
export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    // Check if agent has contracts
    const agent = await db.agent.findUnique({
      where: { id },
      include: {
        _count: {
          select: { contracts: true },
        },
      },
    });

    if (!agent) {
      return NextResponse.json({ error: 'المندوب غير موجود' }, { status: 404 });
    }

    if (agent._count.contracts > 0) {
      return NextResponse.json(
        { error: `لا يمكن حذف المندوب لأنه مرتبط بـ ${agent._count.contracts} عقد` },
        { status: 400 }
      );
    }

    await db.agent.delete({ where: { id } });

    return NextResponse.json({ message: 'تم حذف المندوب بنجاح' });
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && (error as { code: string }).code === 'P2025') {
      return NextResponse.json({ error: 'المندوب غير موجود' }, { status: 404 });
    }
    console.error('Error deleting agent:', error);
    return NextResponse.json({ error: 'فشل في حذف المندوب' }, { status: 500 });
  }
}
