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
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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

export default function BackupPage() {
  const [schedules, setSchedules] = useState<BackupSchedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [creatingBackup, setCreatingBackup] = useState(false);
  const [saving, setSaving] = useState(false);

  // Dialog states
  const [showAddDialog, setShowAddDialog] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    frequency: 'daily' as BackupFrequency,
    time: '02:00',
  });

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/backup');
      if (res.ok) {
        const data = await res.json();
        setSchedules(Array.isArray(data) ? data : data.data || []);
      }
    } catch {
      toast.error('فشل في تحميل بيانات النسخ الاحتياطي');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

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
        fetchData();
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
        fetchData();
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
        fetchData();
      } else {
        toast.error('فشل في حذف الجدول');
      }
    } catch {
      toast.error('فشل في حذف الجدول');
    }
  };

  const handleManualBackup = async () => {
    if (!confirm('هل تريد إنشاء نسخة احتياطية يدوية الآن؟')) return;
    try {
      setCreatingBackup(true);
      const res = await fetch('/api/backup/manual', { method: 'POST' });
      if (res.ok) {
        toast.success('تم إنشاء النسخة الاحتياطية بنجاح');
        fetchData();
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

  const handleDownloadBackup = async () => {
    try {
      const res = await fetch('/api/backup/download');
      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `backup-${format(new Date(), 'yyyy-MM-dd-HH-mm-ss')}.zip`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        toast.success('تم تحميل النسخة الاحتياطية');
      } else {
        toast.error('فشل في تحميل النسخة الاحتياطية');
      }
    } catch {
      toast.error('فشل في تحميل النسخة الاحتياطية');
    }
  };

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
        <div className="flex gap-2">
          <Skeleton className="h-8 w-20" />
          <Skeleton className="h-8 w-20" />
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">النسخ الاحتياطي</h1>
          <p className="text-muted-foreground mt-1">إدارة جداول النسخ الاحتياطي للنظام</p>
        </div>
        <div className="flex gap-2 self-start">
          <Button
            onClick={handleManualBackup}
            disabled={creatingBackup}
            variant="outline"
            className="gap-2"
          >
            <RefreshCw className={`size-4 ${creatingBackup ? 'animate-spin' : ''}`} />
            نسخة يدوية
          </Button>
          <Button
            onClick={handleDownloadBackup}
            variant="outline"
            className="gap-2"
          >
            <Download className="size-4" />
            تحميل نسخة
          </Button>
          <Button onClick={() => setShowAddDialog(true)} className="gap-2">
            <Plus className="size-4" />
            جدول جديد
          </Button>
        </div>
      </div>

      {/* Quick Actions Info */}
      <div className="grid md:grid-cols-3 gap-4">
        <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={handleManualBackup}>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
              <Play className="size-5 text-primary" />
            </div>
            <div>
              <div className="font-medium text-sm">نسخ احتياطي يدوي</div>
              <div className="text-xs text-muted-foreground">إنشاء نسخة فورية</div>
            </div>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={handleDownloadBackup}>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center shrink-0">
              <Download className="size-5 text-emerald-600" />
            </div>
            <div>
              <div className="font-medium text-sm">تحميل نسخة</div>
              <div className="text-xs text-muted-foreground">تنزيل آخر نسخة احتياطية</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center shrink-0">
              <Database className="size-5 text-amber-600" />
            </div>
            <div>
              <div className="font-medium text-sm">الجداول النشطة</div>
              <div className="text-xs text-muted-foreground">
                {schedules.filter((s) => s.enabled).length} جدول نشط من {schedules.length}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Schedules List */}
      <div>
        <h2 className="text-lg font-semibold mb-4">جداول النسخ الاحتياطي</h2>
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <ScheduleCardSkeleton key={i} />
            ))}
          </div>
        ) : schedules.length === 0 ? (
          <div className="text-center py-16">
            <Database className="size-16 text-muted-foreground/50 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-muted-foreground">لا توجد جداول</h3>
            <p className="text-sm text-muted-foreground mt-1">ابدأ بإنشاء أول جدول نسخ احتياطي</p>
            <Button onClick={() => setShowAddDialog(true)} className="mt-4 gap-2">
              <Plus className="size-4" />
              إنشاء جدول
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {schedules.map((schedule, i) => (
              <motion.div
                key={schedule.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <Card className={`transition-shadow hover:shadow-md ${!schedule.enabled ? 'opacity-60' : ''}`}>
                  <CardContent className="p-4 space-y-4">
                    {/* Header */}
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

                    {/* Schedule Info */}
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

                    {/* Last & Next Run */}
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

                    {/* Actions */}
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
      </div>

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
    </div>
  );
}
