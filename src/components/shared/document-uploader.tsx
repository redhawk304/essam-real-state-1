'use client';

import React, { useCallback, useEffect, useImperativeHandle, useRef, useState, forwardRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Upload,
  X,
  FileText,
  FileSpreadsheet,
  FileImage,
  File,
  Loader2,
  Check,
  AlertCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import type { DocumentEntityType } from '@/lib/types';

export interface UploadedDocument {
  id: string;
  file: File;
  progress: number;
  status: 'staged' | 'uploading' | 'done' | 'error';
  serverPath?: string;
  fileName?: string;
  documentId?: string;
}

export interface DocumentUploaderHandle {
  getFiles: () => UploadedDocument[];
  uploadAll: (entityId: string, entityType: string) => Promise<void>;
  clearAll: () => void;
  hasPendingFiles: () => boolean;
}

interface DocumentUploaderProps {
  entityType: DocumentEntityType;
  entityId?: string;
  accept?: string;
  maxFiles?: number;
  onUploadComplete?: (files: UploadedDocument[]) => void;
  onRemove?: (fileId: string) => void;
  className?: string;
}

function getFileIcon(fileName: string) {
  const ext = fileName.split('.').pop()?.toLowerCase();
  if (['pdf'].includes(ext || '')) return FileText;
  if (['doc', 'docx'].includes(ext || '')) return FileText;
  if (['xls', 'xlsx'].includes(ext || '')) return FileSpreadsheet;
  if (['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(ext || '')) return FileImage;
  return File;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export const DocumentUploader = forwardRef<DocumentUploaderHandle, DocumentUploaderProps>(
  function DocumentUploader(
    { entityType, entityId, accept = '.pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg', maxFiles = 10, onUploadComplete, onRemove, className },
    ref
  ) {
    const [files, setFiles] = useState<UploadedDocument[]>([]);
    const [isDragging, setIsDragging] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    const { toast } = useToast();

    const uploadSingleFile = useCallback(async (fileData: UploadedDocument, targetEntityId: string, targetEntityType: string) => {
      try {
        const formData = new FormData();
        formData.append('file', fileData.file);
        formData.append('entityType', targetEntityType);
        formData.append('entityId', targetEntityId);

        let progress = 10;
        const progressInterval = setInterval(() => {
          progress = Math.min(progress + Math.random() * 20, 90);
          setFiles((prev) =>
            prev.map((f) => (f.id === fileData.id ? { ...f, progress } : f))
          );
        }, 200);

        const res = await fetch('/api/documents/upload', {
          method: 'POST',
          body: formData,
        });

        clearInterval(progressInterval);

        if (res.ok) {
          const data = await res.json();
          setFiles((prev) =>
            prev.map((f) =>
              f.id === fileData.id
                ? { ...f, status: 'done' as const, progress: 100, serverPath: data.data.filePath, documentId: data.data.id, fileName: data.data.fileName }
                : f
            )
          );
        } else {
          const err = await res.json().catch(() => ({}));
          setFiles((prev) =>
            prev.map((f) =>
              f.id === fileData.id
                ? { ...f, status: 'error' as const, error: err.error || 'فشل في رفع الملف' }
                : f
            )
          );
        }
      } catch {
        setFiles((prev) =>
          prev.map((f) =>
            f.id === fileData.id
              ? { ...f, status: 'error' as const, error: 'خطأ في الاتصال' }
              : f
          )
        );
      }
    }, []);

    useImperativeHandle(ref, () => ({
      getFiles: () => files,
      uploadAll: async (targetEntityId: string, targetEntityType: string) => {
        const staged = files.filter((f) => f.status === 'staged');
        if (staged.length === 0) return;

        setFiles((prev) =>
          prev.map((f) =>
            staged.some((s) => s.id === f.id)
              ? { ...f, status: 'uploading' as const, progress: 0 }
              : f
          )
        );

        for (const file of staged) {
          await uploadSingleFile(file, targetEntityId, targetEntityType);
        }

        onUploadComplete?.(files);
      },
      clearAll: () => setFiles([]),
      hasPendingFiles: () => files.some((f) => f.status === 'staged'),
    }), [files, uploadSingleFile, onUploadComplete]);

    // Auto-upload when entityId becomes available
    useEffect(() => {
      const hasStaged = files.some((f) => f.status === 'staged');
      if (!entityId || !hasStaged) return;

      const staged = files.filter((f) => f.status === 'staged');
      staged.forEach((f) => uploadSingleFile({ ...f, status: 'uploading', progress: 0 }, entityId, entityType));
    }, [entityId]);

    const processFiles = useCallback(
      (incoming: FileList | File[]) => {
        const fileArray = Array.from(incoming);
        const remaining = maxFiles - files.length;

        if (remaining <= 0) {
          toast({
            title: 'الحد الأقصى للملفات',
            description: `يمكنك رفع ${maxFiles} ملفات كحد أقصى`,
            variant: 'destructive',
          });
          return;
        }

        const toProcess = fileArray.slice(0, remaining);
        const newFiles: UploadedDocument[] = toProcess.map((file) => ({
          id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
          file,
          progress: 0,
          status: entityId ? ('uploading' as const) : ('staged' as const),
        }));

        setFiles((prev) => [...prev, ...newFiles]);

        if (entityId) {
          newFiles.forEach((f) => uploadSingleFile(f, entityId, entityType));
        }
      },
      [files.length, maxFiles, toast, entityId, entityType, uploadSingleFile]
    );

    const handleDrop = useCallback(
      (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        processFiles(e.dataTransfer.files);
      },
      [processFiles]
    );

    const handleDragOver = useCallback((e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(true);
    }, []);

    const handleDragLeave = useCallback((e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
    }, []);

    const handleInputChange = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
          processFiles(e.target.files);
          e.target.value = '';
        }
      },
      [processFiles]
    );

    const removeFile = useCallback(
      (fileId: string) => {
        setFiles((prev) => prev.filter((f) => f.id !== fileId));
        onRemove?.(fileId);
      },
      [onRemove]
    );

    const retryUpload = useCallback(
      (fileId: string) => {
        const file = files.find((f) => f.id === fileId);
        if (!file || !entityId) return;
        setFiles((prev) =>
          prev.map((f) =>
            f.id === fileId ? { ...f, status: 'uploading' as const, progress: 0 } : f
          )
        );
        uploadSingleFile({ ...file, status: 'uploading', progress: 0 }, entityId, entityType);
      },
      [files, entityId, entityType, uploadSingleFile]
    );

    return (
      <div className={cn('space-y-4', className)}>
        {/* Drop Zone */}
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={() => inputRef.current?.click()}
          className={cn(
            'relative flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-6 cursor-pointer transition-all duration-200',
            isDragging
              ? 'border-primary bg-primary/5'
              : 'border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/50',
            files.length >= maxFiles && 'pointer-events-none opacity-50'
          )}
        >
          <input
            ref={inputRef}
            type="file"
            multiple
            accept={accept}
            onChange={handleInputChange}
            className="hidden"
          />
          <Upload className={cn('size-5', isDragging ? 'text-primary' : 'text-muted-foreground')} />
          <div className="text-center">
            <p className="text-sm font-medium text-foreground">
              {isDragging ? 'أفلت الملفات هنا' : 'اضغط أو اسحب المستندات للرفع'}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              PDF, Word, Excel, صور — الحد الأقصى {maxFiles} ملفات
            </p>
          </div>
        </div>

        {/* Document List */}
        <AnimatePresence mode="popLayout">
          {files.length > 0 && (
            <div className="space-y-2">
              {files.map((file) => {
                const Icon = getFileIcon(file.file.name);
                return (
                  <motion.div
                    key={file.id}
                    layout
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    transition={{ duration: 0.2 }}
                    className="flex items-center gap-3 rounded-lg border bg-card p-3 group"
                  >
                    <div className="flex size-9 items-center justify-center rounded-md bg-muted shrink-0">
                      <Icon className="size-4 text-muted-foreground" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{file.file.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatFileSize(file.file.size)}
                        {file.status === 'staged' && (
                          <span className="text-amber-600 mr-1">(بانتظار الحفظ)</span>
                        )}
                      </p>
                      {file.status === 'uploading' && (
                        <Progress value={file.progress} className="h-1 mt-1.5" />
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {file.status === 'done' && (
                        <div className="size-5 rounded-full bg-emerald-500 flex items-center justify-center">
                          <Check className="size-3 text-white" />
                        </div>
                      )}
                      {file.status === 'error' && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-7 text-amber-500"
                          onClick={() => retryUpload(file.id)}
                        >
                          <AlertCircle className="size-3.5" />
                        </Button>
                      )}
                      {file.status === 'uploading' && (
                        <Loader2 className="size-4 text-primary animate-spin" />
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={(e) => { e.stopPropagation(); removeFile(file.id); }}
                        className="size-7 text-muted-foreground hover:text-destructive"
                      >
                        <X className="size-3.5" />
                      </Button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </AnimatePresence>
      </div>
    );
  }
);
