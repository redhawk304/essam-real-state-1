'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Upload,
  X,
  ImageIcon,
  Film,
  Loader2,
  Check,
  AlertCircle,
  ChevronUp,
  ChevronDown,
  RefreshCw,
  GripVertical,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import type { Media } from '@/lib/types';
import { toast } from 'sonner';

interface NewUpload {
  id: string;
  file: File;
  preview?: string;
  type: 'image' | 'video';
  progress: number;
  status: 'uploading' | 'done' | 'error';
  serverMediaId?: string;
  error?: string;
}

interface MediaManagerProps {
  entityType: 'property' | 'car';
  entityId: string;
  maxFiles?: number;
  className?: string;
}

export function MediaManager({ entityType, entityId, maxFiles = 20, className }: MediaManagerProps) {
  const [existingMedia, setExistingMedia] = useState<Media[]>([]);
  const [newUploads, setNewUploads] = useState<NewUpload[]>([]);
  const [loading, setLoading] = useState(true);
  const [replacingId, setReplacingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const { toast: hookToast } = useToast();

  // Fetch existing media
  const fetchMedia = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/media?entityType=${entityType}&entityId=${entityId}`);
      if (res.ok) {
        const data = await res.json();
        setExistingMedia(data.data || []);
      }
    } catch {
      toast.error('فشل في تحميل الوسائط');
    } finally {
      setLoading(false);
    }
  }, [entityType, entityId]);

  useEffect(() => {
    fetchMedia();
  }, [fetchMedia]);

  const isImage = (file: File) => file.type.startsWith('image/');
  const isVideo = (file: File) => file.type.startsWith('video/');

  // Upload a single new file
  const uploadSingleFile = useCallback(async (upload: NewUpload) => {
    try {
      const formData = new FormData();
      formData.append('file', upload.file);
      formData.append('entityType', entityType);
      formData.append('entityId', entityId);

      let progress = 10;
      const progressInterval = setInterval(() => {
        progress = Math.min(progress + Math.random() * 20, 90);
        setNewUploads((prev) =>
          prev.map((u) => (u.id === upload.id ? { ...u, progress } : u))
        );
      }, 200);

      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      clearInterval(progressInterval);

      if (res.ok) {
        const data = await res.json();
        setNewUploads((prev) =>
          prev.map((u) =>
            u.id === upload.id
              ? { ...u, status: 'done' as const, progress: 100, serverMediaId: data.data.id }
              : u
          )
        );
        // Refresh the existing media list
        fetchMedia();
      } else {
        const err = await res.json().catch(() => ({}));
        setNewUploads((prev) =>
          prev.map((u) =>
            u.id === upload.id
              ? { ...u, status: 'error' as const, error: err.error || 'فشل في رفع الملف' }
              : u
          )
        );
      }
    } catch {
      setNewUploads((prev) =>
        prev.map((u) =>
          u.id === upload.id
            ? { ...u, status: 'error' as const, error: 'خطأ في الاتصال' }
            : u
        )
      );
    }
  }, [entityType, entityId, fetchMedia]);

  // Handle adding new files
  const processFiles = useCallback(
    (incoming: FileList | File[]) => {
      const fileArray = Array.from(incoming);
      const totalFiles = existingMedia.length + newUploads.length;
      const remaining = maxFiles - totalFiles;

      if (remaining <= 0) {
        hookToast({ title: 'الحد الأقصى للملفات', description: `يمكنك رفع ${maxFiles} ملفات كحد أقصى`, variant: 'destructive' });
        return;
      }

      const toProcess = fileArray.slice(0, remaining);
      const uploads: NewUpload[] = toProcess.map((file) => {
        const preview = isImage(file) || isVideo(file) ? URL.createObjectURL(file) : undefined;
        return {
          id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
          file,
          preview,
          type: isVideo(file) ? 'video' : 'image',
          progress: 0,
          status: 'uploading' as const,
        };
      });

      setNewUploads((prev) => [...prev, ...uploads]);
      uploads.forEach((u) => uploadSingleFile(u));
    },
    [existingMedia.length, newUploads.length, maxFiles, hookToast, uploadSingleFile]
  );

  // Delete existing media
  const handleDeleteExisting = useCallback(async (mediaId: string) => {
    try {
      setDeletingId(mediaId);
      const res = await fetch(`/api/media/${mediaId}`, { method: 'DELETE' });
      if (res.ok) {
        setExistingMedia((prev) => prev.filter((m) => m.id !== mediaId));
        toast.success('تم حذف الوسائط');
      } else {
        toast.error('فشل في حذف الوسائط');
      }
    } catch {
      toast.error('فشل في حذف الوسائط');
    } finally {
      setDeletingId(null);
    }
  }, []);

  // Replace existing media
  const handleReplace = useCallback(async (mediaId: string, file: File) => {
    try {
      setReplacingId(mediaId);
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch(`/api/media/${mediaId}`, { method: 'PUT', body: formData });
      if (res.ok) {
        toast.success('تم استبدال الملف');
        fetchMedia();
      } else {
        toast.error('فشل في استبدال الملف');
      }
    } catch {
      toast.error('فشل في استبدال الملف');
    } finally {
      setReplacingId(null);
    }
  }, [fetchMedia]);

  // Reorder: move up
  const handleMoveUp = useCallback((index: number) => {
    if (index <= 0) return;
    const newOrder = [...existingMedia];
    [newOrder[index - 1], newOrder[index]] = [newOrder[index], newOrder[index - 1]];
    setExistingMedia(newOrder);

    // Persist order
    const items = newOrder.map((m, i) => ({ id: m.id, sortOrder: i }));
    fetch('/api/media/reorder', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items }),
    }).catch(() => {
      // Revert on error
      setExistingMedia(existingMedia);
    });
  }, [existingMedia]);

  // Reorder: move down
  const handleMoveDown = useCallback((index: number) => {
    if (index >= existingMedia.length - 1) return;
    const newOrder = [...existingMedia];
    [newOrder[index], newOrder[index + 1]] = [newOrder[index + 1], newOrder[index]];
    setExistingMedia(newOrder);

    const items = newOrder.map((m, i) => ({ id: m.id, sortOrder: i }));
    fetch('/api/media/reorder', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items }),
    }).catch(() => {
      setExistingMedia(existingMedia);
    });
  }, [existingMedia]);

  // Handle replace file selection
  const handleReplaceFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file && replacingId) {
        handleReplace(replacingId, file);
      }
      e.target.value = '';
      setReplacingId(null);
    },
    [replacingId, handleReplace]
  );

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files) {
        processFiles(e.target.files);
        e.target.value = '';
      }
    },
    [processFiles]
  );

  // Remove new upload that failed
  const removeNewUpload = useCallback((id: string) => {
    setNewUploads((prev) => {
      const item = prev.find((u) => u.id === id);
      if (item?.preview) URL.revokeObjectURL(item.preview);
      return prev.filter((u) => u.id !== id);
    });
  }, []);

  // Retry failed upload
  const retryUpload = useCallback(
    (id: string) => {
      const upload = newUploads.find((u) => u.id === id);
      if (!upload) return;
      setNewUploads((prev) =>
        prev.map((u) =>
          u.id === id ? { ...u, status: 'uploading' as const, progress: 0, error: undefined } : u
        )
      );
      uploadSingleFile({ ...upload, status: 'uploading', progress: 0 });
    },
    [newUploads, uploadSingleFile]
  );

  return (
    <div className={cn('space-y-4', className)}>
      {/* Existing Media Grid */}
      {loading ? (
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="aspect-square rounded-lg bg-muted animate-pulse" />
          ))}
        </div>
      ) : existingMedia.length > 0 ? (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground font-medium">الوسائط الحالية ({existingMedia.length})</p>
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
            {existingMedia.map((media, idx) => (
              <motion.div
                key={media.id}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="group relative aspect-square rounded-lg border bg-muted/50 overflow-hidden"
              >
                {/* Preview */}
                {media.fileType === 'video' ? (
                  <video
                    src={media.filePath}
                    className="size-full object-cover"
                    muted
                    preload="metadata"
                  />
                ) : (
                  <img
                    src={media.filePath}
                    alt={media.fileName}
                    className="size-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/placeholder-property.svg';
                    }}
                  />
                )}

                {/* Video icon */}
                {media.fileType === 'video' && (
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 size-8 rounded-full bg-black/50 flex items-center justify-center pointer-events-none">
                    <Film className="size-4 text-white" />
                  </div>
                )}

                {/* Order number */}
                <div className="absolute top-1 right-1 size-5 rounded-full bg-black/50 text-white text-[10px] flex items-center justify-center font-medium">
                  {idx + 1}
                </div>

                {/* Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/20 opacity-0 group-hover:opacity-100 transition-opacity" />

                {/* Action buttons */}
                <div className="absolute inset-0 flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  {/* Move up */}
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon"
                    className="size-7"
                    disabled={idx === 0}
                    onClick={() => handleMoveUp(idx)}
                  >
                    <ChevronUp className="size-3.5" />
                  </Button>

                  {/* Move down */}
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon"
                    className="size-7"
                    disabled={idx === existingMedia.length - 1}
                    onClick={() => handleMoveDown(idx)}
                  >
                    <ChevronDown className="size-3.5" />
                  </Button>

                  {/* Replace */}
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon"
                    className="size-7"
                    disabled={replacingId === media.id}
                    onClick={() => {
                      setReplacingId(media.id);
                      replaceInputRef.current?.click();
                    }}
                  >
                    <RefreshCw className={cn('size-3.5', replacingId === media.id && 'animate-spin')} />
                  </Button>

                  {/* Delete */}
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    className="size-7"
                    disabled={deletingId === media.id}
                    onClick={() => handleDeleteExisting(media.id)}
                  >
                    {deletingId === media.id ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <X className="size-3.5" />
                    )}
                  </Button>
                </div>

                {/* File info */}
                <div className="absolute bottom-1 right-1 left-1 text-[9px] text-white/80 bg-black/40 rounded px-1 flex items-center gap-1 truncate">
                  {media.fileType === 'video' && <Film className="size-2 shrink-0" />}
                  {media.fileName.length > 20 ? media.fileName.slice(0, 18) + '...' : media.fileName}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      ) : null}

      {/* Separator */}
      {existingMedia.length > 0 && (
        <div className="border-t" />
      )}

      {/* New upload drop zone */}
      <div
        onClick={() => inputRef.current?.click()}
        className="relative flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-6 cursor-pointer hover:border-primary/50 hover:bg-muted/50 transition-all duration-200"
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/*,video/*"
          onChange={handleInputChange}
          className="hidden"
        />
        {/* Hidden input for replace */}
        <input
          ref={replaceInputRef}
          type="file"
          accept="image/*,video/*"
          onChange={handleReplaceFileChange}
          className="hidden"
        />
        <Upload className="size-5 text-muted-foreground" />
        <p className="text-sm font-medium text-foreground">
          إضافة صور وفيديو جديدة
        </p>
        <p className="text-xs text-muted-foreground">
          صور وفيديوهات — الحد الأقصى {maxFiles} ملفات
        </p>
      </div>

      {/* New uploads in progress */}
      <AnimatePresence mode="popLayout">
        {newUploads.length > 0 && (
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
            {newUploads.map((upload) => (
              <motion.div
                key={upload.id}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="group relative aspect-square rounded-lg border bg-muted/50 overflow-hidden"
              >
                {upload.type === 'image' && upload.preview ? (
                  <img src={upload.preview} alt={upload.file.name} className="size-full object-cover" />
                ) : upload.type === 'video' ? (
                  <div className="flex size-full items-center justify-center bg-black/10">
                    {upload.preview ? (
                      <video src={upload.preview} className="size-full object-cover" muted />
                    ) : (
                      <Film className="size-8 text-muted-foreground/50" />
                    )}
                  </div>
                ) : null}

                {/* Uploading */}
                {upload.status === 'uploading' && (
                  <>
                    <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                      <Loader2 className="size-6 text-white animate-spin" />
                    </div>
                    <div className="absolute bottom-0 inset-x-0 p-1.5">
                      <Progress value={upload.progress} className="h-1" />
                    </div>
                  </>
                )}

                {/* Done */}
                {upload.status === 'done' && (
                  <div className="absolute top-1 right-1 size-5 rounded-full bg-emerald-500 flex items-center justify-center">
                    <Check className="size-3 text-white" />
                  </div>
                )}

                {/* Error */}
                {upload.status === 'error' && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="gap-1 text-xs"
                      onClick={(e) => { e.stopPropagation(); retryUpload(upload.id); }}
                    >
                      <AlertCircle className="size-3" />
                      إعادة
                    </Button>
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
