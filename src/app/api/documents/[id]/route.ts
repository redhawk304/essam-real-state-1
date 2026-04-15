import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir, unlink } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import { db } from '@/lib/db';

type RouteParams = { params: Promise<{ id: string }> };

// DELETE /api/documents/[id] - Delete document
export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const document = await db.document.findUnique({ where: { id } });

    if (!document) {
      return NextResponse.json({ error: 'الوثيقة غير موجودة' }, { status: 404 });
    }

    // Try to delete the file from disk
    try {
      const filePath = path.join(process.cwd(), 'public', document.filePath);
      if (existsSync(filePath)) {
        await unlink(filePath);
      }
    } catch {
      // Ignore file deletion errors
    }

    await db.document.delete({ where: { id } });

    return NextResponse.json({ message: 'تم حذف الوثيقة بنجاح' });
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && (error as { code: string }).code === 'P2025') {
      return NextResponse.json({ error: 'الوثيقة غير موجودة' }, { status: 404 });
    }
    console.error('Error deleting document:', error);
    return NextResponse.json({ error: 'فشل في حذف الوثيقة' }, { status: 500 });
  }
}

// PUT /api/documents/[id] - Replace document file
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const existing = await db.document.findUnique({ where: { id } });

    if (!existing) {
      return NextResponse.json({ error: 'الوثيقة غير موجودة' }, { status: 404 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json(
        { error: 'لم يتم تحديد ملف' },
        { status: 400 }
      );
    }

    // Validate file size (20MB max)
    const maxSize = 20 * 1024 * 1024;
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: 'حجم الملف كبير جداً. الحد الأقصى 20 ميغابايت.' },
        { status: 400 }
      );
    }

    // Generate unique filename
    const ext = path.extname(file.name) || '.pdf';
    const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;

    // Determine upload directory
    const folderName = existing.entityType === 'property' ? 'properties'
      : existing.entityType === 'car' ? 'cars'
      : existing.entityType === 'owner' ? 'owners'
      : 'contracts';
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'documents', folderName);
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

    // Determine file type from extension
    const extLower = ext.toLowerCase().replace('.', '');
    const fileType = ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(extLower)
      ? 'image'
      : ['mp4', 'avi', 'mov', 'mkv'].includes(extLower)
        ? 'video'
        : extLower;

    // Update database record
    const webPath = `/uploads/documents/${folderName}/${uniqueName}`;
    const updated = await db.document.update({
      where: { id },
      data: {
        fileName: file.name,
        filePath: webPath,
        fileType,
        fileSize: file.size,
      },
    });

    return NextResponse.json({ data: updated });
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && (error as { code: string }).code === 'P2025') {
      return NextResponse.json({ error: 'الوثيقة غير موجودة' }, { status: 404 });
    }
    console.error('Error replacing document:', error);
    return NextResponse.json({ error: 'فشل في تحديث الوثيقة' }, { status: 500 });
  }
}
