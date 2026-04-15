import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { z } from 'zod';

const agentCreateSchema = z.object({
  name: z.string().min(1, 'الاسم مطلوب'),
  phone: z.string().min(1, 'رقم الهاتف مطلوب'),
  phone2: z.string().optional().nullable(),
  email: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  idNumber: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  defaultCommissionRate: z.number().min(0).max(100).default(2.5),
  defaultCommissionAmount: z.number().min(0).optional().nullable(),
  defaultCommissionCurrency: z.string().default('SYP'),
  status: z.enum(['active', 'inactive']).default('active'),
});

// GET /api/agents - List agents
export async function GET() {
  try {
    const agents = await db.agent.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { contracts: true },
        },
      },
    });

    return NextResponse.json({ data: agents });
  } catch (error) {
    console.error('Error fetching agents:', error);
    return NextResponse.json(
      { error: 'فشل في جلب المندوبين' },
      { status: 500 }
    );
  }
}

// POST /api/agents - Create agent
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validated = agentCreateSchema.parse(body);

    const agent = await db.agent.create({
      data: {
        name: validated.name,
        phone: validated.phone,
        phone2: validated.phone2 || null,
        email: validated.email || null,
        address: validated.address || null,
        idNumber: validated.idNumber || null,
        notes: validated.notes || null,
        defaultCommissionRate: validated.defaultCommissionRate,
        defaultCommissionAmount: validated.defaultCommissionAmount ?? null,
        defaultCommissionCurrency: validated.defaultCommissionCurrency,
        status: validated.status,
      },
      include: {
        _count: {
          select: { contracts: true },
        },
      },
    });

    return NextResponse.json({ data: agent }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'بيانات غير صالحة', details: error.issues },
        { status: 400 }
      );
    }
    console.error('Error creating agent:', error);
    return NextResponse.json(
      { error: 'فشل في إنشاء المندوب' },
      { status: 500 }
    );
  }
}
