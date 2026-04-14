import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { z } from 'zod';

const propertyUpdateSchema = z.object({
  title: z.string().min(1).optional(),
  propertyType: z.enum(['apartment', 'house', 'land', 'commercial', 'villa', 'office', 'shop']).optional(),
  address: z.string().min(1).optional(),
  city: z.string().optional(),
  latitude: z.number().optional().nullable(),
  longitude: z.number().optional().nullable(),
  area: z.number().positive().optional().nullable(),
  rooms: z.number().int().min(0).optional().nullable(),
  bathrooms: z.number().int().min(0).optional().nullable(),
  floor: z.number().int().min(0).optional().nullable(),
  description: z.string().optional().nullable(),
  price: z.number().min(0).optional(),
  currency: z.enum(['SYP', 'USD']).optional(),
  status: z.enum(['available_for_rent', 'available_for_sale', 'rented', 'sold']).optional(),
  ownerId: z.string().min(1).optional(),
});

type RouteParams = { params: Promise<{ id: string }> };

// GET /api/properties/[id] - Get single property
export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const property = await db.property.findUnique({
      where: { id },
      include: {
        owner: true,
        contracts: {
          include: {
            customer: true,
            payments: true,
          },
          orderBy: { createdAt: 'desc' },
        },
        documents: true,
        media: true,
      },
    });

    if (!property) {
      return NextResponse.json({ error: 'العقار غير موجود' }, { status: 404 });
    }

    return NextResponse.json({ data: property });
  } catch (error) {
    console.error('Error fetching property:', error);
    return NextResponse.json({ error: 'فشل في جلب العقار' }, { status: 500 });
  }
}

// PUT /api/properties/[id] - Update property
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();
    const validated = propertyUpdateSchema.parse(body);

    const property = await db.property.update({
      where: { id },
      data: {
        ...(validated.title !== undefined && { title: validated.title }),
        ...(validated.propertyType !== undefined && { propertyType: validated.propertyType }),
        ...(validated.address !== undefined && { address: validated.address }),
        ...(validated.city !== undefined && { city: validated.city }),
        ...(validated.latitude !== undefined && { latitude: validated.latitude }),
        ...(validated.longitude !== undefined && { longitude: validated.longitude }),
        ...(validated.area !== undefined && { area: validated.area }),
        ...(validated.rooms !== undefined && { rooms: validated.rooms }),
        ...(validated.bathrooms !== undefined && { bathrooms: validated.bathrooms }),
        ...(validated.floor !== undefined && { floor: validated.floor }),
        ...(validated.description !== undefined && { description: validated.description }),
        ...(validated.price !== undefined && { price: validated.price }),
        ...(validated.currency !== undefined && { currency: validated.currency }),
        ...(validated.status !== undefined && { status: validated.status }),
        ...(validated.ownerId !== undefined && { ownerId: validated.ownerId }),
      },
      include: {
        owner: { select: { id: true, name: true, phone: true } },
      },
    });

    return NextResponse.json({ data: property });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'بيانات غير صالحة', details: error.issues },
        { status: 400 }
      );
    }
    if (error && typeof error === 'object' && 'code' in error && (error as { code: string }).code === 'P2025') {
      return NextResponse.json({ error: 'العقار غير موجود' }, { status: 404 });
    }
    console.error('Error updating property:', error);
    return NextResponse.json({ error: 'فشل في تحديث العقار' }, { status: 500 });
  }
}

// DELETE /api/properties/[id] - Delete property
export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const property = await db.property.findUnique({
      where: { id },
      include: {
        _count: { select: { contracts: true } },
      },
    });

    if (!property) {
      return NextResponse.json({ error: 'العقار غير موجود' }, { status: 404 });
    }

    if (property._count.contracts > 0) {
      return NextResponse.json(
        { error: 'لا يمكن حذف العقار لوجود عقود مرتبطة' },
        { status: 400 }
      );
    }

    await db.property.delete({ where: { id } });

    return NextResponse.json({ message: 'تم حذف العقار بنجاح' });
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && (error as { code: string }).code === 'P2025') {
      return NextResponse.json({ error: 'العقار غير موجود' }, { status: 404 });
    }
    console.error('Error deleting property:', error);
    return NextResponse.json({ error: 'فشل في حذف العقار' }, { status: 500 });
  }
}
