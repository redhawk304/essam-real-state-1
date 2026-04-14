import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { z } from 'zod';

const propertyCreateSchema = z.object({
  title: z.string().min(1, 'عنوان العقار مطلوب'),
  propertyType: z.enum(['apartment', 'house', 'land', 'commercial', 'villa', 'office', 'shop']),
  address: z.string().min(1, 'العنوان مطلوب'),
  city: z.string().default(''),
  latitude: z.number().optional().nullable(),
  longitude: z.number().optional().nullable(),
  area: z.number().positive().optional().nullable(),
  rooms: z.number().int().min(0).optional().nullable(),
  bathrooms: z.number().int().min(0).optional().nullable(),
  floor: z.number().int().min(0).optional().nullable(),
  description: z.string().optional().nullable(),
  price: z.number().min(0, 'السعر مطلوب'),
  currency: z.enum(['SYP', 'USD']).default('SYP'),
  status: z.enum(['available_for_rent', 'available_for_sale', 'rented', 'sold']).default('available_for_rent'),
  ownerId: z.string().min(1, 'المالك مطلوب'),
});

const propertyUpdateSchema = propertyCreateSchema.partial();

// GET /api/properties - List properties
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const propertyType = searchParams.get('propertyType');
    const city = searchParams.get('city');
    const ownerId = searchParams.get('ownerId');
    const q = searchParams.get('q')?.trim();

    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (propertyType) where.propertyType = propertyType;
    if (city) where.city = { contains: city };
    if (ownerId) where.ownerId = ownerId;
    if (q) {
      (where as Record<string, unknown>).OR = [
        { title: { contains: q } },
        { address: { contains: q } },
        { description: { contains: q } },
      ];
    }

    const properties = await db.property.findMany({
      where: Object.keys(where).length > 0 ? where : undefined,
      orderBy: { createdAt: 'desc' },
      include: {
        owner: { select: { id: true, name: true, phone: true } },
        media: true,
        _count: { select: { contracts: true, documents: true } },
      },
    });

    return NextResponse.json({ data: properties });
  } catch (error) {
    console.error('Error fetching properties:', error);
    return NextResponse.json(
      { error: 'فشل في جلب العقارات' },
      { status: 500 }
    );
  }
}

// POST /api/properties - Create property
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validated = propertyCreateSchema.parse(body);

    const property = await db.property.create({
      data: {
        title: validated.title,
        propertyType: validated.propertyType,
        address: validated.address,
        city: validated.city,
        latitude: validated.latitude,
        longitude: validated.longitude,
        area: validated.area,
        rooms: validated.rooms,
        bathrooms: validated.bathrooms,
        floor: validated.floor,
        description: validated.description,
        price: validated.price,
        currency: validated.currency,
        status: validated.status,
        ownerId: validated.ownerId,
      },
      include: {
        owner: { select: { id: true, name: true, phone: true } },
      },
    });

    return NextResponse.json({ data: property }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'بيانات غير صالحة', details: error.issues },
        { status: 400 }
      );
    }
    if (error && typeof error === 'object' && 'code' in error && (error as { code: string }).code === 'P2003') {
      return NextResponse.json({ error: 'المالك غير موجود' }, { status: 400 });
    }
    console.error('Error creating property:', error);
    return NextResponse.json(
      { error: 'فشل في إنشاء العقار' },
      { status: 500 }
    );
  }
}
