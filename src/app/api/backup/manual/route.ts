import { NextResponse } from 'next/server';
import { copyFile, mkdir, readdir, stat, unlink } from 'fs/promises';
import path from 'path';
import fs from 'fs';

export async function POST() {
  try {
    const backupDir = path.join(process.cwd(), 'public', 'uploads', 'backups');
    await mkdir(backupDir, { recursive: true });

    // Find the actual database file
    const dbPath = path.join(process.cwd(), 'db', 'custom.db');
    if (!fs.existsSync(dbPath)) {
      return NextResponse.json(
        { error: 'ملف قاعدة البيانات غير موجود' },
        { status: 400 }
      );
    }

    // Create timestamped backup
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const backupFileName = `backup_${timestamp}.db`;
    const backupPath = path.join(backupDir, backupFileName);

    await copyFile(dbPath, backupPath);
    const fileStat = await stat(backupPath);

    // Clean up old backups (keep last 15)
    await cleanupOldBackups(backupDir, 15);

    return NextResponse.json({
      data: {
        fileName: backupFileName,
        filePath: `/uploads/backups/${backupFileName}`,
        fileSize: fileStat.size,
        createdAt: new Date().toISOString(),
      },
      message: 'تم إنشاء النسخة الاحتياطية بنجاح',
    });
  } catch (error) {
    console.error('Error executing manual backup:', error);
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

    for (let i = keepCount; i < backupFiles.length; i++) {
      try {
        await unlink(backupFiles[i].path);
      } catch {
        // Ignore individual deletion errors
      }
    }
  } catch {
    // Ignore cleanup errors
  }
}
