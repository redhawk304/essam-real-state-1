import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { z } from 'zod';
import { copyFile, mkdir, readdir, stat, unlink } from 'fs/promises';
import path from 'path';
import fs from 'fs';

const backupScheduleSchema = z.object({
  name: z.string().min(1, 'اسم الجدول مطلوب'),
  frequency: z.enum(['daily', 'weekly', 'monthly']),
  time: z.string().regex(/^\d{2}:\d{2}$/, 'صيغة الوقت غير صالحة (HH:mm)'),
  enabled: z.boolean().default(true),
});

// GET /api/backup - List backup schedules
export async function GET() {
  try {
    const schedules = await db.backupSchedule.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ data: schedules });
  } catch (error) {
    console.error('Error fetching backup schedules:', error);
    return NextResponse.json(
      { error: 'فشل في جلب جداول النسخ الاحتياطي' },
      { status: 500 }
    );
  }
}

// POST /api/backup - Create backup schedule
export async function POST(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const isRun = searchParams.get('run') === 'true';

    // If run=true, execute a backup immediately
    if (isRun) {
      return executeBackup();
    }

    const body = await request.json();
    const validated = backupScheduleSchema.parse(body);

    // Calculate nextRun based on frequency and time
    const nextRun = calculateNextRun(validated.frequency, validated.time);

    const schedule = await db.backupSchedule.create({
      data: {
        name: validated.name,
        frequency: validated.frequency,
        time: validated.time,
        enabled: validated.enabled,
        nextRun,
      },
    });

    return NextResponse.json({ data: schedule }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'بيانات غير صالحة', details: error.issues },
        { status: 400 }
      );
    }
    console.error('Error creating backup schedule:', error);
    return NextResponse.json(
      { error: 'فشل في إنشاء جدول النسخ الاحتياطي' },
      { status: 500 }
    );
  }
}

function calculateNextRun(frequency: string, time: string): Date {
  const now = new Date();
  const [hours, minutes] = time.split(':').map(Number);
  const next = new Date();
  next.setHours(hours, minutes, 0, 0);

  if (next <= now) {
    switch (frequency) {
      case 'daily':
        next.setDate(next.getDate() + 1);
        break;
      case 'weekly':
        next.setDate(next.getDate() + 7);
        break;
      case 'monthly':
        next.setMonth(next.getMonth() + 1);
        break;
    }
  }

  return next;
}

async function executeBackup() {
  try {
    const backupDir = path.join(process.cwd(), 'public', 'uploads', 'backups');
    await mkdir(backupDir, { recursive: true });

    const dbPath = path.join(process.cwd(), 'db', 'custom.db');

    if (!fs.existsSync(dbPath)) {
      return NextResponse.json(
        { error: 'ملف قاعدة البيانات غير موجود' },
        { status: 400 }
      );
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const backupFileName = `backup_${timestamp}.db`;
    const backupPath = path.join(backupDir, backupFileName);

    await copyFile(dbPath, backupPath);

    const stats = await stat(backupPath);

    // Clean up old backups (keep last 10)
    await cleanupOldBackups(backupDir, 10);

    return NextResponse.json({
      data: {
        fileName: backupFileName,
        filePath: `/uploads/backups/${backupFileName}`,
        fileSize: stats.size,
        createdAt: new Date().toISOString(),
      },
      message: 'تم إنشاء النسخة الاحتياطية بنجاح',
    });
  } catch (error) {
    console.error('Error executing backup:', error);
    return NextResponse.json(
      { error: 'فشل في إنشاء النسخة الاحتياطية' },
      { status: 500 }
    );
  }
}

async function cleanupOldBackups(backupDir: string, keepCount: number) {
  try {
    const files = await readdir(backupDir);
    const backupFiles = files
      .filter((f) => f.startsWith('backup_') && f.endsWith('.db'))
      .map((f) => ({
        name: f,
        path: path.join(backupDir, f),
        time: fs.statSync(path.join(backupDir, f)).mtime.getTime(),
      }))
      .sort((a, b) => b.time - a.time);

    // Delete files beyond keepCount
    for (let i = keepCount; i < backupFiles.length; i++) {
      try {
        await unlink(backupFiles[i].path);
      } catch {
        // Ignore deletion errors for cleanup
      }
    }
  } catch {
    // Ignore cleanup errors
  }
}
