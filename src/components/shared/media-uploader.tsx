'use client';

import React, { useCallback, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, X, ImageIcon, Film, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import type { MediaType } from '@/lib/types';

interface UploadedFile {
  id: string;
  file: File;
  preview?: string;
  type: MediaType;
  progress: number;
  status: 'uploading' | 'done' | 'error';
  serverPath?: string;
}

interface MediaUploaderProps {
  entityType: 'property' | 'car';
  entityId?: string;
  maxFiles?: number;
  accept?: string;
  onUploadComplete?: (files: UploadedFile[]) => void;
  onRemove?: (fileId: string) => void;
  className?: string;
}

export function MediaUploader({
  entityType,
  entityId,
  maxFiles = 10,
  accept = 'image/*,video/*',
  onUploadComplete,
  onRemove,
  className,
}: MediaUploaderProps) {
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const isImage = (file: File) => file.type.startsWith('image/');
  const isVideo = (file: File) => file.type.startsWith('video/');

  const simulateUpload = useCallback(async (fileId: string) => {
    // Simulate progress
    for (let progress = 0; progress <= 100; progress += 20) {
      await new Promise((resolve) => setTimeout(resolve, 200));
      setFiles((prev) =>
        prev.map((f) => (f.id === fileId ? { ...f, progress } : f))
      );
    }

    // Mark as done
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
      const newFiles: UploadedFile[] = toProcess.map((file) => {
        const preview = isImage(file) ? URL.createObjectURL(file) : undefined;
        return {
          id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
          file,
          preview,
          type: isVideo(file) ? 'video' : 'image',
          progress: 0,
          status: 'uploading',
        };
      });

      setFiles((prev) => [...prev, ...newFiles]);

      // Simulate upload for each file
      newFiles.forEach((newFile) => {
        simulateUpload(newFile.id);
      });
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
      setFiles((prev) => {
        const file = prev.find((f) => f.id === fileId);
        if (file?.preview) URL.revokeObjectURL(file.preview);
        return prev.filter((f) => f.id !== fileId);
      });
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
          'relative flex flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed p-8 cursor-pointer transition-all duration-200',
          isDragging
            ? 'border-primary bg-primary/5 scale-[1.01]'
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
        <div
          className={cn(
            'flex size-12 items-center justify-center rounded-full transition-colors',
            isDragging ? 'bg-primary/10' : 'bg-muted'
          )}
        >
          <Upload className={cn('size-5', isDragging ? 'text-primary' : 'text-muted-foreground')} />
        </div>
        <div className="text-center">
          <p className="text-sm font-medium text-foreground">
            {isDragging ? 'أفلت الملفات هنا' : 'اضغط أو اسحب الملفات للرفع'}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            صور وفيديوهات — الحد الأقصى {maxFiles} ملفات
          </p>
        </div>
      </div>

      {/* File Previews */}
      <AnimatePresence mode="popLayout">
        {files.length > 0 && (
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
            {files.map((file) => (
              <motion.div
                key={file.id}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.2 }}
                className="group relative aspect-square rounded-lg border bg-muted/50 overflow-hidden"
              >
                {/* Preview */}
                {file.type === 'image' && file.preview ? (
                  <img
                    src={file.preview}
                    alt={file.file.name}
                    className="size-full object-cover"
                  />
                ) : (
                  <div className="flex size-full items-center justify-center">
                    <Film className="size-8 text-muted-foreground/50" />
                  </div>
                )}

                {/* Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

                {/* Delete Button */}
                <Button
                  type="button"
                  variant="destructive"
                  size="icon"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeFile(file.id);
                  }}
                  className="absolute top-1 left-1 size-6 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X className="size-3" />
                </Button>

                {/* Progress Bar */}
                {file.status === 'uploading' && (
                  <div className="absolute bottom-0 inset-x-0 p-1.5">
                    <Progress value={file.progress} className="h-1" />
                  </div>
                )}

                {/* Loading spinner */}
                {file.status === 'uploading' && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                    <Loader2 className="size-6 text-white animate-spin" />
                  </div>
                )}

                {/* File size label */}
                <div className="absolute bottom-1 right-1 text-[10px] text-white/80 bg-black/40 rounded px-1">
                  {(file.file.size / 1024 / 1024).toFixed(1)} MB
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </AnimatePresence>

      {/* Files Count */}
      {files.length > 0 && (
        <p className="text-xs text-muted-foreground">
          {files.filter((f) => f.status === 'done').length} من {files.length} ملفات تم رفعها
        </p>
      )}
    </div>
  );
}
