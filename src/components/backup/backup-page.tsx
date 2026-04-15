'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Database,
  Plus,
  Trash2,
  Download,
  RefreshCw,
  Clock,
  CheckCircle,
  Play,
  FolderOpen,
  Upload,
  HardDrive,
  AlertTriangle,
  RotateCcw,
  X,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { BACKUP_FREQUENCY_LABELS } from '@/lib/constants';
import type { BackupSchedule, BackupFrequency } from '@/lib/types';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';

interface BackupFile {
  fileName: string;
  filePath: string;
  fileSize: number;
  createdAt: string;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function BackupPage() {
  const [schedules, setSchedules] = useState<BackupSchedule[]>([]);
  const [backups, setBackups] = useState<BackupFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [creatingBackup, setCreatingBackup] = useState(false);
  const [saving, setSaving] = useState(false);

  // Dialog states
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showRestoreDialog, setShowRestoreDialog] = useState(false);
  const [restoreFileName, setRestoreFileName] = useState('');
  const [restoring, setRestoring] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    frequency: 'daily' as BackupFrequency,
    time: '02:00',
  });

  const fetchSchedules = useCallback(async () => {
    try {
      const res = await fetch('/api/backup');
      if (res.ok) {
        const data = await res.json();
        setSchedules(Array.isArray(data) ? data : data.data || []);
      }
    } catch {
      // silent
    }
  }, []);

  const fetchBackups = useCallback(async () => {
    try {
      const res = await fetch('/api/backup/list');
      if (res.ok) {
        const data = await res.json();
        setBackups(data.data || []);
      }
    } catch {
      // silent
    }
  }, []);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      await Promise.all([fetchSchedules(), fetchBackups()]);
    } finally {
      setLoading(false);
    }
  }, [fetchSchedules, fetchBackups]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // ─── Schedule CRUD ────────────────────────────────

  const handleCreateSchedule = async () => {
    if (!formData.name) {
      toast.error('يرجى إدخال اسم الجدول');
      return;
    }
    try {
      setSaving(true);
      const res = await fetch('/api/backup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      if (res.ok) {
        toast.success('تم إنشاء جدول النسخ الاحتياطي بنجاح');
        setShowAddDialog(false);
        setFormData({ name: '', frequency: 'daily', time: '02:00' });
        fetchSchedules();
      } else {
        const err = await res.json();
        toast.error(err.error || 'حدث خطأ أثناء الحفظ');
      }
    } catch {
      toast.error('فشل في إنشاء الجدول');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleSchedule = async (schedule: BackupSchedule) => {
    try {
      const res = await fetch(`/api/backup/${schedule.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...schedule, enabled: !schedule.enabled }),
      });
      if (res.ok) {
        toast.success(schedule.enabled ? 'تم تعطيل الجدول' : 'تم تفعيل الجدول');
        fetchSchedules();
      } else {
        toast.error('فشل في تحديث الجدول');
      }
    } catch {
      toast.error('فشل في تحديث الجدول');
    }
  };

  const handleDeleteSchedule = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذا الجدول؟')) return;
    try {
      const res = await fetch(`/api/backup/${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('تم حذف الجدول بنجاح');
        fetchSchedules();
      } else {
        toast.error('فشل في حذف الجدول');
      }
    } catch {
      toast.error('فشل في حذف الجدول');
    }
  };

  // ─── Manual Backup ────────────────────────────────

  const handleManualBackup = async () => {
    try {
      setCreatingBackup(true);
      const res = await fetch('/api/backup/manual', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        toast.success(data.message || 'تم إنشاء النسخة الاحتياطية بنجاح');
        fetchBackups();
      } else {
        const err = await res.json();
        toast.error(err.error || 'فشل في إنشاء النسخة الاحتياطية');
      }
    } catch {
      toast.error('فشل في إنشاء النسخة الاحتياطية');
    } finally {
      setCreatingBackup(false);
    }
  };

  // ─── Save to chosen folder (File System Access API) ─────────

  const handleSaveToFolder = async () => {
    // Check if File System Access API is supported
    if (!('showDirectoryPicker' in window)) {
      toast.error('المتصفح لا يدعم اختيار المجلد. سيتم التحميل كملف عادي.');
      handleDownloadLatest();
      return;
    }

    try {
      setCreatingBackup(true);

      // 1. Create a backup first
      const backupRes = await fetch('/api/backup/manual', { method: 'POST' });
      if (!backupRes.ok) {
        const err = await backupRes.json();
        toast.error(err.error || 'فشل في إنشاء النسخة الاحتياطية');
        return;
      }
      const backupData = await backupRes.json();
      fetchBackups();

      // 2. Ask user to pick a folder
      const dirHandle = await (window as unknown as { showDirectoryPicker: () => Promise<FileSystemDirectoryHandle> }).showDirectoryPicker();

      // 3. Download the file from the download endpoint
      const downloadRes = await fetch('/api/backup/download');
      if (!downloadRes.ok) {
        toast.error('فشل في تحميل ملف النسخة الاحتياطية');
        return;
      }
      const blob = await downloadRes.blob();
      const backupName = backupData.data?.fileName || `backup-${format(new Date(), 'yyyy-MM-dd-HH-mm-ss')}.db`;

      // 4. Save to the chosen folder
      const fileHandle = await dirHandle.getFileHandle(backupName, { create: true });
      const writable = await fileHandle.createWritable();
      await writable.write(blob);
      await writable.close();

      toast.success(`تم حفظ النسخة الاحتياطية في المجلد المختاد: ${backupName}`);
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'name' in err && (err as { name: string }).name === 'AbortError') {
        // User cancelled folder picker
        return;
      }
      console.error('Error saving to folder:', err);
      toast.error('فشل في حفظ النسخة الاحتياطية في المجلد');
    } finally {
      setCreatingBackup(false);
    }
  };

  // ─── Download ─────────────────────────────────────

  const handleDownloadLatest = async () => {
    try {
      const res = await fetch('/api/backup/download');
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        toast.error(err?.error || 'فشل في تحميل النسخة الاحتياطية');
        return;
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `backup-${format(new Date(), 'yyyy-MM-dd-HH-mm-ss')}.db`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      toast.success('تم تحميل النسخة الاحتياطية');
    } catch {
      toast.error('فشل في تحميل النسخة الاحتياطية');
    }
  };

  const handleDownloadFile = async (fileName: string) => {
    try {
      // Download specific backup file
      const res = await fetch(`/uploads/backups/${fileName}`);
      if (!res.ok) {
        toast.error('فشل في تحميل الملف');
        return;
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      toast.success('تم تحميل الملف');
    } catch {
      toast.error('فشل في تحميل الملف');
    }
  };

  // ─── Restore ──────────────────────────────────────

  const handleRestore = async (fileName: string) => {
    setRestoreFileName(fileName);
    setShowRestoreDialog(true);
  };

  const confirmRestore = async () => {
    try {
      setRestoring(true);
      const res = await fetch('/api/backup/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName: restoreFileName }),
      });
      if (res.ok) {
        const data = await res.json();
        toast.success(data.message);
        setShowRestoreDialog(false);
        // Auto-reload after restore
        setTimeout(() => window.location.reload(), 1500);
      } else {
        const err = await res.json();
        toast.error(err.error || 'فشل في استعادة النسخة الاحتياطية');
      }
    } catch {
      toast.error('فشل في استعادة النسخة الاحتياطية');
    } finally {
      setRestoring(false);
    }
  };

  // ─── Render ───────────────────────────────────────

  const ScheduleCardSkeleton = () => (
    <Card>
      <CardContent className="p-4 space-y-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-5 w-16" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-24" />
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6 p-4 md:p-6 max-w-5xl">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl md:text-3xl font-bold">النسخ الاحتياطي</h1>
        <p className="text-muted-foreground mt-1">إنشاء وتحميل واستعادة النسخ الاحتياطية</p>
      </div>

      {/* Quick Action Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0 }}
        >
          <Card className="hover:shadow-md transition-shadow cursor-pointer border-dashed border-2 border-primary/30 hover:border-primary/60" onClick={handleManualBackup}>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                {creatingBackup ? (
                  <RefreshCw className="size-5 text-primary animate-spin" />
                ) : (
                  <Play className="size-5 text-primary" />
                )}
              </div>
              <div>
                <div className="font-medium text-sm">نسخ احتياطي يدوي</div>
                <div className="text-xs text-muted-foreground">إنشاء نسخة فورية</div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
        >
          <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={handleSaveToFolder}>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center shrink-0">
                <FolderOpen className="size-5 text-emerald-600" />
              </div>
              <div>
                <div className="font-medium text-sm">حفظ في مجلد</div>
                <div className="text-xs text-muted-foreground">اختر موقع الحفظ</div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={handleDownloadLatest}>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-sky-100 flex items-center justify-center shrink-0">
                <Download className="size-5 text-sky-600" />
              </div>
              <div>
                <div className="font-medium text-sm">تحميل آخر نسخة</div>
                <div className="text-xs text-muted-foreground">تنزيل إلى الجهاز</div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => setShowAddDialog(true)}>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center shrink-0">
                <Plus className="size-5 text-amber-600" />
              </div>
              <div>
                <div className="font-medium text-sm">جدول جديد</div>
                <div className="text-xs text-muted-foreground">
                  {schedules.filter((s) => s.enabled).length} نشط من {schedules.length}
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Backup Files List */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <HardDrive className="size-5 text-primary" />
                <CardTitle className="text-base">ملفات النسخ الاحتياطية</CardTitle>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="secondary">{backups.length} نسخة</Badge>
                <Button variant="ghost" size="icon" onClick={fetchBackups} className="size-8">
                  <RefreshCw className="size-3.5" />
                </Button>
              </div>
            </div>
            <CardDescription>جميع النسخ الاحتياطية المخزنة — يتم الاحتفاظ بآخر 15 نسخة</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-14 rounded-lg" />
                ))}
              </div>
            ) : backups.length === 0 ? (
              <div className="text-center py-10">
                <Database className="size-12 text-muted-foreground/40 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">لا توجد نسخ احتياطية بعد</p>
                <Button onClick={handleManualBackup} variant="outline" className="mt-3 gap-2 text-sm">
                  <Play className="size-3.5" />
                  إنشاء أول نسخة
                </Button>
              </div>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {backups.map((backup, i) => (
                  <motion.div
                    key={backup.fileName}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.03 }}
                    className="flex items-center justify-between p-3 rounded-lg border hover:bg-accent/50 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-md bg-muted flex items-center justify-center shrink-0">
                        <Database className="size-4 text-muted-foreground" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-medium text-sm truncate" dir="ltr">{backup.fileName}</div>
                        <div className="text-xs text-muted-foreground flex items-center gap-2">
                          <span>{formatFileSize(backup.fileSize)}</span>
                          <span>•</span>
                          <span>{format(new Date(backup.createdAt), 'yyyy/MM/dd HH:mm', { locale: ar })}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="gap-1 text-xs"
                        onClick={() => handleDownloadFile(backup.fileName)}
                      >
                        <Download className="size-3" />
                        تحميل
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="gap-1 text-xs text-amber-600 hover:text-amber-700"
                        onClick={() => handleRestore(backup.fileName)}
                      >
                        <RotateCcw className="size-3" />
                        استعادة
                      </Button>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Schedule Cards */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Clock className="size-5" />
            جداول النسخ التلقائي
          </h2>
        </div>
        {schedules.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center">
              <Clock className="size-12 text-muted-foreground/40 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">لا توجد جداول نسخ تلقائية</p>
              <Button onClick={() => setShowAddDialog(true)} variant="outline" className="mt-3 gap-2 text-sm">
                <Plus className="size-3.5" />
                إنشاء جدول
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {schedules.map((schedule, i) => (
              <motion.div
                key={schedule.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + i * 0.05 }}
              >
                <Card className={`transition-shadow hover:shadow-md ${!schedule.enabled ? 'opacity-60' : ''}`}>
                  <CardContent className="p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Database className="size-4 text-primary" />
                        <h3 className="font-semibold text-sm">{schedule.name}</h3>
                      </div>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={schedule.enabled}
                          onCheckedChange={() => handleToggleSchedule(schedule)}
                        />
                        <Badge variant={schedule.enabled ? 'default' : 'secondary'}>
                          {schedule.enabled ? 'مفعّل' : 'معطّل'}
                        </Badge>
                      </div>
                    </div>

                    <div className="space-y-2 text-sm">
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Clock className="size-3" />
                        <span>التكرار: {BACKUP_FREQUENCY_LABELS[schedule.frequency]}</span>
                      </div>
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Clock className="size-3" />
                        <span>الوقت: {schedule.time}</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="p-2 rounded-lg bg-muted/50">
                        <div className="text-muted-foreground">آخر تشغيل</div>
                        <div className="font-medium flex items-center gap-1">
                          {schedule.lastRun ? (
                            <>
                              <CheckCircle className="size-3 text-emerald-500" />
                              {format(new Date(schedule.lastRun), 'yyyy/MM/dd HH:mm', { locale: ar })}
                            </>
                          ) : (
                            <span className="text-muted-foreground">لم يُنفّذ بعد</span>
                          )}
                        </div>
                      </div>
                      <div className="p-2 rounded-lg bg-muted/50">
                        <div className="text-muted-foreground">التشغيل القادم</div>
                        <div className="font-medium">
                          {schedule.nextRun ? (
                            format(new Date(schedule.nextRun), 'yyyy/MM/dd HH:mm', { locale: ar })
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="gap-1 text-xs flex-1"
                        onClick={() => handleToggleSchedule(schedule)}
                      >
                        <RefreshCw className="size-3" />
                        {schedule.enabled ? 'تعطيل' : 'تفعيل'}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="gap-1 text-xs text-destructive hover:text-destructive"
                        onClick={() => handleDeleteSchedule(schedule.id)}
                      >
                        <Trash2 className="size-3" />
                        حذف
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>

      {/* Add Schedule Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>إنشاء جدول نسخ احتياطي جديد</DialogTitle>
            <DialogDescription>إعداد جدول تلقائي للنسخ الاحتياطي</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label>اسم الجدول *</Label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="مثال: نسخ يومي تلقائي"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>التكرار *</Label>
                <Select value={formData.frequency} onValueChange={(v: BackupFrequency) => setFormData({ ...formData, frequency: v })}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.entries(BACKUP_FREQUENCY_LABELS) as [BackupFrequency, string][]).map(([key, label]) => (
                      <SelectItem key={key} value={key}>{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>وقت التنفيذ *</Label>
                <Input
                  type="time"
                  value={formData.time}
                  onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                  dir="ltr"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddDialog(false)}>إلغاء</Button>
            <Button onClick={handleCreateSchedule} disabled={saving}>
              {saving ? 'جاري الحفظ...' : 'إنشاء'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Restore Confirmation Dialog */}
      <Dialog open={showRestoreDialog} onOpenChange={setShowRestoreDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-rose-600">
              <AlertTriangle className="size-5" />
              تأكيد الاستعادة
            </DialogTitle>
            <DialogDescription>
              سيتم استعادة قاعدة البيانات من النسخة الاحتياطية التالية. سيتم حفظ نسخة احتياطية من الحالة الحالية تلقائياً قبل الاستعادة.
            </DialogDescription>
          </DialogHeader>
          <div className="p-3 rounded-lg border bg-amber-50">
            <div className="text-sm font-medium truncate" dir="ltr">{restoreFileName}</div>
          </div>
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200">
            <p className="text-sm text-rose-700 font-medium">تحذير: سيتم استبدال جميع البيانات الحالية بالبيانات من النسخة الاحتياطية المختارة!</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRestoreDialog(false)}>
              إلغاء
            </Button>
            <Button
              variant="destructive"
              onClick={confirmRestore}
              disabled={restoring}
              className="gap-2"
            >
              {restoring ? (
                <RefreshCw className="size-4 animate-spin" />
              ) : (
                <RotateCcw className="size-4" />
              )}
              {restoring ? 'جاري الاستعادة...' : 'استعادة'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
