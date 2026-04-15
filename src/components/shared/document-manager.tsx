'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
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
  Download,
  RefreshCw,
  Eye,
  ExternalLink,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import type { Document } from '@/lib/types';
import { toast } from 'sonner';

interface NewDocUpload {
  id: string;
  file: File;
  progress: number;
  status: 'uploading' | 'done' | 'error';
  documentId?: string;
  error?: string;
}

interface DocumentManagerProps {
  entityType: 'property' | 'car' | 'owner' | 'contract';
  entityId: string;
  maxFiles?: number;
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

function getFileIconColor(fileName: string): string {
  const ext = fileName.split('.').pop()?.toLowerCase();
  if (['pdf'].includes(ext || '')) return 'text-red-500';
  if (['doc', 'docx'].includes(ext || '')) return 'text-blue-500';
  if (['xls', 'xlsx'].includes(ext || '')) return 'text-emerald-500';
  if (['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(ext || '')) return 'text-purple-500';
  return 'text-muted-foreground';
}

function isPreviewable(fileType: string): boolean {
  return ['pdf', 'png', 'jpg', 'jpeg', 'gif', 'webp'].includes(fileType);
}

export function DocumentManager({ entityType, entityId, maxFiles = 20, className }: DocumentManagerProps) {
  const [existingDocs, setExistingDocs] = useState<Document[]>([]);
  const [newUploads, setNewUploads] = useState<NewDocUpload[]>([]);
  const [loading, setLoading] = useState(true);
  const [replacingId, setReplacingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);

  // Fetch existing documents
  const fetchDocs = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/documents?entityType=${entityType}&entityId=${entityId}`);
      if (res.ok) {
        const data = await res.json();
        setExistingDocs(data.data || []);
      }
    } catch {
      toast.error('فشل في تحميل الوثائق');
    } finally {
      setLoading(false);
    }
  }, [entityType, entityId]);

  useEffect(() => {
    fetchDocs();
  }, [fetchDocs]);

  // Upload a single new document
  const uploadSingleFile = useCallback(async (upload: NewDocUpload) => {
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

      const res = await fetch('/api/documents/upload', { method: 'POST', body: formData });
      clearInterval(progressInterval);

      if (res.ok) {
        const data = await res.json();
        setNewUploads((prev) =>
          prev.map((u) =>
            u.id === upload.id
              ? { ...u, status: 'done' as const, progress: 100, documentId: data.data.id }
              : u
          )
        );
        fetchDocs();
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
  }, [entityType, entityId, fetchDocs]);

  // Handle adding new files
  const processFiles = useCallback(
    (incoming: FileList | File[]) => {
      const fileArray = Array.from(incoming);
      const remaining = maxFiles - existingDocs.length - newUploads.length;

      if (remaining <= 0) {
        toast.error(`يمكنك رفع ${maxFiles} ملفات كحد أقصى`);
        return;
      }

      const toProcess = fileArray.slice(0, remaining);
      const uploads: NewDocUpload[] = toProcess.map((file) => ({
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        file,
        progress: 0,
        status: 'uploading' as const,
      }));

      setNewUploads((prev) => [...prev, ...uploads]);
      uploads.forEach((u) => uploadSingleFile(u));
    },
    [existingDocs.length, newUploads.length, maxFiles, uploadSingleFile]
  );

  // Delete existing document
  const handleDeleteExisting = useCallback(async (docId: string) => {
    try {
      setDeletingId(docId);
      const res = await fetch(`/api/documents/${docId}`, { method: 'DELETE' });
      if (res.ok) {
        setExistingDocs((prev) => prev.filter((d) => d.id !== docId));
        toast.success('تم حذف الوثيقة');
      } else {
        toast.error('فشل في حذف الوثيقة');
      }
    } catch {
      toast.error('فشل في حذف الوثيقة');
    } finally {
      setDeletingId(null);
    }
  }, []);

  // Replace existing document
  const handleReplace = useCallback(async (docId: string, file: File) => {
    try {
      setReplacingId(docId);
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch(`/api/documents/${docId}`, { method: 'PUT', body: formData });
      if (res.ok) {
        toast.success('تم استبدال الوثيقة');
        fetchDocs();
      } else {
        toast.error('فشل في استبدال الوثيقة');
      }
    } catch {
      toast.error('فشل في استبدال الوثيقة');
    } finally {
      setReplacingId(null);
    }
  }, [fetchDocs]);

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
      {/* Existing Documents List */}
      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="h-14 rounded-lg bg-muted animate-pulse" />
          ))}
        </div>
      ) : existingDocs.length > 0 ? (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground font-medium">الوثائق الحالية ({existingDocs.length})</p>
          <div className="space-y-2">
            {existingDocs.map((doc) => {
              const Icon = getFileIcon(doc.fileName);
              const iconColor = getFileIconColor(doc.fileName);
              return (
                <motion.div
                  key={doc.id}
                  layout
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-3 rounded-lg border bg-card p-3 group hover:bg-accent/30 transition-colors"
                >
                  {/* File Icon */}
                  <div className="flex size-9 items-center justify-center rounded-md bg-muted shrink-0">
                    <Icon className={cn('size-4', iconColor)} />
                  </div>

                  {/* File Info */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{doc.fileName}</p>
                    <p className="text-xs text-muted-foreground">
                      {doc.fileSize && formatFileSize(doc.fileSize)}
                      {doc.fileSize && ' • '}
                      {new Date(doc.createdAt).toLocaleDateString('ar-SY')}
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 shrink-0">
                    {/* View/Download */}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      asChild
                    >
                      <a href={doc.filePath} target="_blank" rel="noopener noreferrer">
                        {isPreviewable(doc.fileType) ? (
                          <Eye className="size-3.5" />
                        ) : (
                          <Download className="size-3.5" />
                        )}
                      </a>
                    </Button>

                    {/* Replace */}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8 text-muted-foreground hover:text-primary"
                      disabled={replacingId === doc.id}
                      onClick={() => {
                        setReplacingId(doc.id);
                        replaceInputRef.current?.click();
                      }}
                    >
                      {replacingId === doc.id ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <RefreshCw className="size-3.5" />
                      )}
                    </Button>

                    {/* Delete */}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8 text-muted-foreground hover:text-destructive"
                      disabled={deletingId === doc.id}
                      onClick={() => handleDeleteExisting(doc.id)}
                    >
                      {deletingId === doc.id ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <X className="size-3.5" />
                      )}
                    </Button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Separator */}
      {existingDocs.length > 0 && <div className="border-t" />}

      {/* New upload drop zone */}
      <div
        onClick={() => inputRef.current?.click()}
        className="relative flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-6 cursor-pointer hover:border-primary/50 hover:bg-muted/50 transition-all duration-200"
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg"
          onChange={handleInputChange}
          className="hidden"
        />
        {/* Hidden input for replace */}
        <input
          ref={replaceInputRef}
          type="file"
          accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg"
          onChange={handleReplaceFileChange}
          className="hidden"
        />
        <Upload className="size-5 text-muted-foreground" />
        <p className="text-sm font-medium text-foreground">
          إضافة وثائق جديدة
        </p>
        <p className="text-xs text-muted-foreground">
          PDF, Word, Excel, صور — الحد الأقصى {maxFiles} ملفات
        </p>
      </div>

      {/* New uploads in progress */}
      <AnimatePresence mode="popLayout">
        {newUploads.length > 0 && (
          <div className="space-y-2">
            {newUploads.map((upload) => {
              const Icon = getFileIcon(upload.file.name);
              const iconColor = getFileIconColor(upload.file.name);
              return (
                <motion.div
                  key={upload.id}
                  layout
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="flex items-center gap-3 rounded-lg border bg-card p-3"
                >
                  <div className="flex size-9 items-center justify-center rounded-md bg-muted shrink-0">
                    <Icon className={cn('size-4', iconColor)} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{upload.file.name}</p>
                    <p className="text-xs text-muted-foreground">{formatFileSize(upload.file.size)}</p>
                    {upload.status === 'uploading' && (
                      <Progress value={upload.progress} className="h-1 mt-1.5" />
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {upload.status === 'done' && (
                      <div className="size-5 rounded-full bg-emerald-500 flex items-center justify-center">
                        <Check className="size-3 text-white" />
                      </div>
                    )}
                    {upload.status === 'error' && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-7 text-amber-500"
                        onClick={() => retryUpload(upload.id)}
                      >
                        <AlertCircle className="size-3.5" />
                      </Button>
                    )}
                    {upload.status === 'uploading' && (
                      <Loader2 className="size-4 text-primary animate-spin" />
                    )}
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
