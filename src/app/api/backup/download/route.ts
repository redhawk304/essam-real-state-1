import { NextRequest, NextResponse } from 'next/server';
import { readdir, stat } from 'fs/promises';
import path from 'path';
import fs from 'fs';

export async function GET() {
  try {
    const backupDir = path.join(process.cwd(), 'public', 'uploads', 'backups');

    if (!fs.existsSync(backupDir)) {
      return NextResponse.json(
        { error: 'لا توجد نسخ احتياطية' },
        { status: 404 }
      );
    }

    // Find the latest backup
    const files = await readdir(backupDir);
    const backupFiles = files
      .filter((f) => f.startsWith('backup_') && f.endsWith('.db'))
      .map((f) => ({
        name: f,
        path: path.join(backupDir, f),
        time: fs.statSync(path.join(backupDir, f)).mtime.getTime(),
      }))
      .sort((a, b) => b.time - a.time);

    if (backupFiles.length === 0) {
      return NextResponse.json(
        { error: 'لا توجد نسخ احتياطية' },
        { status: 404 }
      );
    }

    const latest = backupFiles[0];
    const fileBuffer = fs.readFileSync(latest.path);

    return new NextResponse(fileBuffer, {
      headers: {
        'Content-Type': 'application/x-sqlite3',
        'Content-Disposition': `attachment; filename="${latest.name}"`,
      },
    });
  } catch (error) {
    console.error('Error downloading backup:', error);
    return NextResponse.json(
      { error: 'فشل في تحميل النسخة الاحتياطية' },
      { status: 500 }
    );
  }
}
