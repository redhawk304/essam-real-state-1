'use client';

import React, { useCallback, useEffect, useImperativeHandle, useRef, useState, forwardRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, X, ImageIcon, Film, Loader2, Check, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import type { MediaType } from '@/lib/types';

export interface UploadedFile {
  id: string;
  file: File;
  preview?: string;
  type: MediaType;
  progress: number;
  status: 'staged' | 'uploading' | 'done' | 'error';
  serverPath?: string;
  error?: string;
  mediaId?: string;
}

export interface MediaUploaderHandle {
  /** Get all staged/ready files for deferred upload */
  getFiles: () => UploadedFile[];
  /** Trigger upload of all staged files to a specific entity */
  uploadAll: (entityId: string, entityType: string) => Promise<void>;
  /** Clear all files */
  clearAll: () => void;
  /** Check if there are pending files */
  hasPendingFiles: () => boolean;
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

export const MediaUploader = forwardRef<MediaUploaderHandle, MediaUploaderProps>(
  function MediaUploader(
    { entityType, entityId, maxFiles = 10, accept = 'image/*,video/*', onUploadComplete, onRemove, className },
    ref
  ) {
    const [files, setFiles] = useState<UploadedFile[]>([]);
    const [isDragging, setIsDragging] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    const { toast } = useToast();
    const entityIdRef = useRef(entityId);

    // Keep entityIdRef in sync
    useEffect(() => {
      entityIdRef.current = entityId;
    }, [entityId]);

    const isImage = (file: File) => file.type.startsWith('image/');
    const isVideo = (file: File) => file.type.startsWith('video/');

    const uploadSingleFile = useCallback(async (fileData: UploadedFile, targetEntityId: string, targetEntityType: string) => {
      try {
        const formData = new FormData();
        formData.append('file', fileData.file);
        formData.append('entityType', targetEntityType);
        formData.append('entityId', targetEntityId);

        // Progress simulation
        let progress = 10;
        const progressInterval = setInterval(() => {
          progress = Math.min(progress + Math.random() * 20, 90);
          setFiles((prev) =>
            prev.map((f) => (f.id === fileData.id ? { ...f, progress } : f))
          );
        }, 200);

        const res = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
        });

        clearInterval(progressInterval);

        if (res.ok) {
          const data = await res.json();
          setFiles((prev) =>
            prev.map((f) =>
              f.id === fileData.id
                ? { ...f, status: 'done' as const, progress: 100, serverPath: data.data.filePath, mediaId: data.data.id }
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

    // Imperative handle for parent component
    useImperativeHandle(ref, () => ({
      getFiles: () => files,
      uploadAll: async (targetEntityId: string, targetEntityType: string) => {
        const staged = files.filter((f) => f.status === 'staged' || (f.status === 'done' && !f.mediaId));
        if (staged.length === 0) return;

        // Mark all as uploading
        setFiles((prev) =>
          prev.map((f) =>
            staged.some((s) => s.id === f.id)
              ? { ...f, status: 'uploading' as const, progress: 0 }
              : f
          )
        );

        // Upload sequentially to avoid overwhelming the server
        for (const file of staged) {
          await uploadSingleFile(file, targetEntityId, targetEntityType);
        }

        // Call callback
        const updatedFiles = files.filter((f) => staged.some((s) => s.id === f.id));
        onUploadComplete?.(updatedFiles);
      },
      clearAll: () => {
        files.forEach((f) => {
          if (f.preview) URL.revokeObjectURL(f.preview);
        });
        setFiles([]);
      },
      hasPendingFiles: () => files.some((f) => f.status === 'staged'),
    }), [files, uploadSingleFile, onUploadComplete]);

    // Auto-upload when entityId becomes available and there are staged files
    useEffect(() => {
      const hasStaged = files.some((f) => f.status === 'staged');
      if (!entityId || !hasStaged) return;

      const staged = files.filter((f) => f.status === 'staged');
      // Mark as uploading and start upload - let uploadSingleFile handle progress
      staged.forEach((f) => {
        uploadSingleFile({ ...f, status: 'uploading', progress: 0 }, entityId, entityType);
      });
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
        const newFiles: UploadedFile[] = toProcess.map((file) => {
          const preview = isImage(file) || isVideo(file) ? URL.createObjectURL(file) : undefined;
          return {
            id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
            file,
            preview,
            type: isVideo(file) ? 'video' : 'image',
            progress: 0,
            status: entityId ? ('uploading' as const) : ('staged' as const),
          };
        });

        setFiles((prev) => [...prev, ...newFiles]);

        // If entityId exists, upload immediately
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
      async (fileId: string) => {
        setFiles((prev) => {
          const file = prev.find((f) => f.id === fileId);
          if (file?.preview) URL.revokeObjectURL(file.preview);
          return prev.filter((f) => f.id !== fileId);
        });

        const file = files.find((f) => f.id === fileId);
        if (file?.mediaId) {
          try {
            await fetch(`/api/media/${file.mediaId}`, { method: 'DELETE' });
          } catch {
            // Ignore
          }
        }
        onRemove?.(fileId);
      },
      [files, onRemove]
    );

    const retryUpload = useCallback(
      (fileId: string) => {
        const file = files.find((f) => f.id === fileId);
        if (!file || !entityId) return;
        setFiles((prev) =>
          prev.map((f) =>
            f.id === fileId ? { ...f, status: 'uploading' as const, progress: 0, error: undefined } : f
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
                    <img src={file.preview} alt={file.file.name} className="size-full object-cover" />
                  ) : file.type === 'video' ? (
                    <div className="flex size-full items-center justify-center bg-black/10">
                      {file.preview ? (
                        <video src={file.preview} className="size-full object-cover" muted />
                      ) : (
                        <Film className="size-8 text-muted-foreground/50" />
                      )}
                      {!file.preview && (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="size-10 rounded-full bg-black/50 flex items-center justify-center">
                            <Film className="size-5 text-white" />
                          </div>
                        </div>
                      )}
                    </div>
                  ) : null}

                  {/* Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

                  {/* Delete Button */}
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    onClick={(e) => { e.stopPropagation(); removeFile(file.id); }}
                    className="absolute top-1 left-1 size-6 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="size-3" />
                  </Button>

                  {/* Staged badge */}
                  {file.status === 'staged' && (
                    <div className="absolute top-1 right-1 px-1.5 py-0.5 bg-amber-500 text-white text-[9px] rounded font-medium">
                      بانتظار الحفظ
                    </div>
                  )}

                  {/* Uploading */}
                  {file.status === 'uploading' && (
                    <>
                      <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                        <Loader2 className="size-6 text-white animate-spin" />
                      </div>
                      <div className="absolute bottom-0 inset-x-0 p-1.5">
                        <Progress value={file.progress} className="h-1" />
                      </div>
                    </>
                  )}

                  {/* Done */}
                  {file.status === 'done' && (
                    <div className="absolute top-1 right-1 size-5 rounded-full bg-emerald-500 flex items-center justify-center">
                      <Check className="size-3 text-white" />
                    </div>
                  )}

                  {/* Error */}
                  {file.status === 'error' && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        className="gap-1 text-xs"
                        onClick={(e) => { e.stopPropagation(); retryUpload(file.id); }}
                      >
                        <AlertCircle className="size-3" />
                        إعادة
                      </Button>
                    </div>
                  )}

                  {/* File info */}
                  <div className="absolute bottom-1 right-1 text-[10px] text-white/80 bg-black/40 rounded px-1 flex items-center gap-1">
                    {file.type === 'video' && <Film className="size-2" />}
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
            {files.filter((f) => f.status === 'done' && f.mediaId).length} من {files.length} ملفات تم رفعها
            {files.some((f) => f.status === 'staged') && (
              <span className="text-amber-600 mr-1">({files.filter((f) => f.status === 'staged').length} بانتظار الحفظ)</span>
            )}
          </p>
        )}
      </div>
    );
  }
);
