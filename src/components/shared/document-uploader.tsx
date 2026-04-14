'use client';

import React, { useCallback, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Upload,
  X,
  FileText,
  FileSpreadsheet,
  FileImage,
  File,
  Download,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import type { DocumentEntityType } from '@/lib/types';

interface UploadedDocument {
  id: string;
  file: File;
  progress: number;
  status: 'uploading' | 'done' | 'error';
  serverPath?: string;
  fileName?: string;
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

export function DocumentUploader({
  entityType,
  entityId,
  accept = '.pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg',
  maxFiles = 10,
  onUploadComplete,
  onRemove,
  className,
}: DocumentUploaderProps) {
  const [files, setFiles] = useState<UploadedDocument[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const simulateUpload = useCallback(async (fileId: string) => {
    for (let progress = 0; progress <= 100; progress += 25) {
      await new Promise((resolve) => setTimeout(resolve, 150));
      setFiles((prev) =>
        prev.map((f) => (f.id === fileId ? { ...f, progress } : f))
      );
    }
    setFiles((prev) =>
      prev.map((f) =>
        f.id === fileId ? { ...f, status: 'done' as const, progress: 100 } : f
      )
    );
  }, []);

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
        status: 'uploading',
      }));

      setFiles((prev) => [...prev, ...newFiles]);

      newFiles.forEach((newFile) => simulateUpload(newFile.id));
    },
    [files.length, maxFiles, toast, simulateUpload]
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
                  {/* Icon */}
                  <div className="flex size-9 items-center justify-center rounded-md bg-muted shrink-0">
                    <Icon className="size-4 text-muted-foreground" />
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{file.file.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatFileSize(file.file.size)}
                    </p>
                    {file.status === 'uploading' && (
                      <Progress value={file.progress} className="h-1 mt-1.5" />
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 shrink-0">
                    {file.status === 'done' && (
                      <Button variant="ghost" size="icon" className="size-7 text-muted-foreground">
                        <Download className="size-3.5" />
                      </Button>
                    )}
                    {file.status === 'uploading' && (
                      <Loader2 className="size-4 text-primary animate-spin" />
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeFile(file.id);
                      }}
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
