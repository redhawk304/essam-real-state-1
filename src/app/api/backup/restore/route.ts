import { NextRequest, NextResponse } from 'next/server';
import { copyFile, mkdir } from 'fs/promises';
import path from 'path';
import fs from 'fs';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { fileName } = body;

    if (!fileName || typeof fileName !== 'string') {
      return NextResponse.json(
        { error: 'اسم الملف مطلوب' },
        { status: 400 }
      );
    }

    // Security: only allow backup files
    if (!fileName.startsWith('backup_') || !fileName.endsWith('.db')) {
      return NextResponse.json(
        { error: 'اسم ملف غير صالح' },
        { status: 400 }
      );
    }

    const backupDir = path.join(process.cwd(), 'public', 'uploads', 'backups');
    const backupPath = path.join(backupDir, fileName);

    if (!fs.existsSync(backupPath)) {
      return NextResponse.json(
        { error: 'ملف النسخة الاحتياطية غير موجود' },
        { status: 404 }
      );
    }

    const dbDir = path.join(process.cwd(), 'db');
    const dbPath = path.join(dbDir, 'custom.db');

    // Ensure db directory exists
    await mkdir(dbDir, { recursive: true });

    // Create a timestamped backup of current db before restoring
    if (fs.existsSync(dbPath)) {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      const preRestoreName = `pre_restore_${timestamp}.db`;
      const preRestorePath = path.join(backupDir, preRestoreName);
      await copyFile(dbPath, preRestorePath);
    }

    // Copy the backup file to the database location
    await copyFile(backupPath, dbPath);

    return NextResponse.json({
      message: 'تم استعادة النسخة الاحتياطية بنجاح. يرجى إعادة تحميل الصفحة.',
    });
  } catch (error) {
    console.error('Error restoring backup:', error);
    return NextResponse.json(
      { error: 'فشل في استعادة النسخة الاحتياطية' },
      { status: 500 }
    );
  }
}
