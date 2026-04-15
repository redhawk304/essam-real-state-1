import { NextRequest, NextResponse } from 'next/server';
import { readdir, stat } from 'fs/promises';
import path from 'path';
import fs from 'fs';

export async function GET() {
  try {
    const backupDir = path.join(process.cwd(), 'public', 'uploads', 'backups');

    if (!fs.existsSync(backupDir)) {
      return NextResponse.json({ data: [] });
    }

    const files = await readdir(backupDir);
    const backups = files
      .filter((f) => f.startsWith('backup_') && f.endsWith('.db'))
      .map((f) => {
        try {
          const filePath = path.join(backupDir, f);
          const fileStat = fs.statSync(filePath);
          return {
            fileName: f,
            filePath: `/uploads/backups/${f}`,
            fileSize: fileStat.size,
            createdAt: fileStat.mtime.toISOString(),
          };
        } catch {
          return null;
        }
      })
      .filter(Boolean)
      .sort((a, b) => new Date(b!.createdAt).getTime() - new Date(a!.createdAt).getTime());

    return NextResponse.json({ data: backups });
  } catch (error) {
    console.error('Error listing backups:', error);
    return NextResponse.json(
      { error: 'فشل في جلب قائمة النسخ الاحتياطية' },
      { status: 500 }
    );
  }
}
