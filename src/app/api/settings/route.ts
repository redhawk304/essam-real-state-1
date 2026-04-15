import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { z } from 'zod';

const settingsUpdateSchema = z.object({
  companyName: z.string().min(1).max(100).optional(),
  companyNameEn: z.string().max(100).optional().nullable(),
  subtitle: z.string().max(100).optional().nullable(),
  logoPath: z.string().max(500).optional(),
  primaryColor: z.string().max(50).optional(),
  sidebarStyle: z.enum(['dark', 'light']).optional(),
});

// GET /api/settings - Get app settings (singleton)
export async function GET() {
  try {
    let settings = await db.appSettings.findFirst();

    // Create default settings if none exist
    if (!settings) {
      settings = await db.appSettings.create({ data: {} });
    }

    return NextResponse.json({
      data: {
        companyName: settings.companyName,
        companyNameEn: settings.companyNameEn,
        subtitle: settings.subtitle,
        logoPath: settings.logoPath,
        primaryColor: settings.primaryColor,
        sidebarStyle: settings.sidebarStyle,
      },
    });
  } catch (error) {
    console.error('Error fetching settings:', error);
    return NextResponse.json(
      { error: 'فشل في جلب الإعدادات' },
      { status: 500 }
    );
  }
}

// PUT /api/settings - Update app settings
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const validated = settingsUpdateSchema.parse(body);

    let settings = await db.appSettings.findFirst();

    // Create default if none exist
    if (!settings) {
      settings = await db.appSettings.create({ data: {} });
    }

    const updated = await db.appSettings.update({
      where: { id: settings.id },
      data: {
        ...(validated.companyName !== undefined && { companyName: validated.companyName }),
        ...(validated.companyNameEn !== undefined && { companyNameEn: validated.companyNameEn || null }),
        ...(validated.subtitle !== undefined && { subtitle: validated.subtitle || null }),
        ...(validated.logoPath !== undefined && { logoPath: validated.logoPath }),
        ...(validated.primaryColor !== undefined && { primaryColor: validated.primaryColor }),
        ...(validated.sidebarStyle !== undefined && { sidebarStyle: validated.sidebarStyle }),
      },
    });

    return NextResponse.json({
      data: {
        companyName: updated.companyName,
        companyNameEn: updated.companyNameEn,
        subtitle: updated.subtitle,
        logoPath: updated.logoPath,
        primaryColor: updated.primaryColor,
        sidebarStyle: updated.sidebarStyle,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'بيانات غير صالحة', details: error.issues },
        { status: 400 }
      );
    }
    console.error('Error updating settings:', error);
    return NextResponse.json(
      { error: 'فشل في تحديث الإعدادات' },
      { status: 500 }
    );
  }
}
