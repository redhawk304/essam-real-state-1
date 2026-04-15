import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir, unlink } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import { db } from '@/lib/db';

type RouteParams = { params: Promise<{ id: string }> };

// DELETE /api/media/[id] - Delete media
export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const media = await db.media.findUnique({ where: { id } });

    if (!media) {
      return NextResponse.json({ error: 'الوسائط غير موجودة' }, { status: 404 });
    }

    // Try to delete the file from disk
    try {
      const filePath = path.join(process.cwd(), 'public', media.filePath);
      if (existsSync(filePath)) {
        await unlink(filePath);
      }
    } catch {
      // Ignore file deletion errors
    }

    await db.media.delete({ where: { id } });

    return NextResponse.json({ message: 'تم حذف الوسائط بنجاح' });
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && (error as { code: string }).code === 'P2025') {
      return NextResponse.json({ error: 'الوسائط غير موجودة' }, { status: 404 });
    }
    console.error('Error deleting media:', error);
    return NextResponse.json({ error: 'فشل في حذف الوسائط' }, { status: 500 });
  }
}

// PUT /api/media/[id] - Replace media file
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const existing = await db.media.findUnique({ where: { id } });

    if (!existing) {
      return NextResponse.json({ error: 'الوسائط غير موجودة' }, { status: 404 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json(
        { error: 'لم يتم تحديد ملف' },
        { status: 400 }
      );
    }

    // Validate file type
    const isVideo = file.type.startsWith('video/');
    if (!isVideo && !file.type.startsWith('image/')) {
      return NextResponse.json(
        { error: 'نوع الملف غير مدعوم. يُرجى رفع صور أو فيديوهات فقط.' },
        { status: 400 }
      );
    }

    // Validate file size
    const maxSize = isVideo ? 50 * 1024 * 1024 : 10 * 1024 * 1024;
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: `حجم الملف كبير جداً. الحد الأقصى ${isVideo ? '50' : '10'} ميغابايت.` },
        { status: 400 }
      );
    }

    // Generate unique filename
    const ext = path.extname(file.name) || (isVideo ? '.mp4' : '.jpg');
    const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;

    // Determine upload directory from existing path
    const folderName = existing.entityType === 'property' ? 'properties' : 'cars';
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', folderName);
    if (!existsSync(uploadDir)) {
      await mkdir(uploadDir, { recursive: true });
    }

    // Write new file
    const filePath = path.join(uploadDir, uniqueName);
    const bytes = await file.arrayBuffer();
    await writeFile(filePath, Buffer.from(bytes));

    // Delete old file
    try {
      const oldFilePath = path.join(process.cwd(), 'public', existing.filePath);
      if (existsSync(oldFilePath)) {
        await unlink(oldFilePath);
      }
    } catch {
      // Ignore
    }

    // Update database record
    const webPath = `/uploads/${folderName}/${uniqueName}`;
    const updated = await db.media.update({
      where: { id },
      data: {
        fileName: file.name,
        filePath: webPath,
        fileType: isVideo ? 'video' : 'image',
        fileSize: file.size,
      },
    });

    return NextResponse.json({ data: updated });
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && (error as { code: string }).code === 'P2025') {
      return NextResponse.json({ error: 'الوسائط غير موجودة' }, { status: 404 });
    }
    console.error('Error replacing media:', error);
    return NextResponse.json({ error: 'فشل في تحديث الوسائط' }, { status: 500 });
  }
}
