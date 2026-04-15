'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Briefcase,
  Search,
  Plus,
  Edit2,
  Trash2,
  Phone,
  Mail,
  MapPin,
  ArrowRight,
  Loader2,
  Clock,
  CheckCircle,
  DollarSign,
  TrendingUp,
  Building2,
  Car,
  UserCheck,
  Users,
  BarChart3,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import type { Broker, Commission, BrokerAnalytics } from '@/lib/types';
import {
  CURRENCY_SYMBOLS,
  BROKER_STATUS_LABELS,
  BROKER_STATUS_COLORS,
  PROCESS_TYPE_LABELS,
  PROCESS_TYPE_COLORS,
  COMMISSION_STATUS_LABELS,
  COMMISSION_STATUS_COLORS,
} from '@/lib/constants';
import { toast } from 'sonner';

type ViewMode = 'list' | 'form' | 'analytics';

export default function BrokersPage() {
  const [view, setView] = useState<ViewMode>('list');

  const [brokers, setBrokers] = useState<Broker[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Form state
  const [editingBroker, setEditingBroker] = useState<Broker | null>(null);
  const [selectedBroker, setSelectedBroker] = useState<Broker | null>(null);
  const [saving, setSaving] = useState(false);

  // Analytics state
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [brokerAnalytics, setBrokerAnalytics] = useState<BrokerAnalytics | null>(null);
  const [brokerCommissions, setBrokerCommissions] = useState<Commission[]>([]);

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    phone2: '',
    email: '',
    address: '',
    idNumber: '',
    defaultCommissionRate: 2.5,
    status: 'active',
    notes: '',
  });

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/brokers');
      if (res.ok) {
        const data = await res.json();
        setBrokers(Array.isArray(data) ? data : data.data || []);
      }
    } catch {
      toast.error('فشل في تحميل بيانات الوسطاء');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredBrokers = brokers.filter((b) => {
    if (!searchQuery) return true;
    return (
      b.name.includes(searchQuery) ||
      b.phone.includes(searchQuery) ||
      b.phone2?.includes(searchQuery) ||
      b.email?.includes(searchQuery) ||
      b.address?.includes(searchQuery)
    );
  });

  const resetForm = () => {
    setFormData({
      name: '',
      phone: '',
      phone2: '',
      email: '',
      address: '',
      idNumber: '',
      defaultCommissionRate: 2.5,
      status: 'active',
      notes: '',
    });
    setEditingBroker(null);
  };

  const openAddForm = () => {
    resetForm();
    setView('form');
  };

  const openEditForm = (broker: Broker) => {
    setEditingBroker(broker);
    setFormData({
      name: broker.name,
      phone: broker.phone,
      phone2: broker.phone2 || '',
      email: broker.email || '',
      address: broker.address || '',
      idNumber: broker.idNumber || '',
      defaultCommissionRate: broker.defaultCommissionRate,
      status: broker.status,
      notes: broker.notes || '',
    });
    setView('form');
  };

  const openAnalyticsView = async (broker: Broker) => {
    setSelectedBroker(broker);
    setView('analytics');
    try {
      setAnalyticsLoading(true);
      const res = await fetch(`/api/brokers/${broker.id}/analytics`);
      if (res.ok) {
        const data = await res.json();
        setBrokerAnalytics(data.data || data);
      }
      const commissionsRes = await fetch(`/api/brokers/${broker.id}/commissions`);
      if (commissionsRes.ok) {
        const commissionsData = await commissionsRes.json();
        setBrokerCommissions(Array.isArray(commissionsData) ? commissionsData : commissionsData.data || []);
      }
    } catch {
      // Use local commission data if available
      setBrokerCommissions(broker.commissions || []);
    } finally {
      setAnalyticsLoading(false);
    }
  };

  const handleBack = () => {
    setView('list');
    resetForm();
    setSelectedBroker(null);
    setBrokerAnalytics(null);
    setBrokerCommissions([]);
  };

  const handleSubmit = async () => {
    if (!formData.name || !formData.phone) {
      toast.error('يرجى إدخال الاسم ورقم الهاتف على الأقل');
      return;
    }

    try {
      setSaving(true);
      const url = editingBroker ? `/api/brokers/${editingBroker.id}` : '/api/brokers';
      const method = editingBroker ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          phone2: formData.phone2 || undefined,
          email: formData.email || undefined,
          address: formData.address || undefined,
          idNumber: formData.idNumber || undefined,
          notes: formData.notes || undefined,
        }),
      });

      if (res.ok) {
        toast.success(editingBroker ? 'تم تحديث بيانات الوسيط بنجاح' : 'تم إضافة الوسيط بنجاح');
        setView('list');
        resetForm();
        fetchData();
      } else {
        const err = await res.json();
        toast.error(err.error || 'حدث خطأ أثناء الحفظ');
      }
    } catch {
      toast.error('فشل في حفظ البيانات');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذا الوسيط؟ سيؤثر ذلك على العمولات المرتبطة.')) return;
    try {
      const res = await fetch(`/api/brokers/${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('تم حذف الوسيط بنجاح');
        fetchData();
      } else {
        toast.error('فشل في حذف الوسيط');
      }
    } catch {
      toast.error('فشل في حذف الوسيط');
    }
  };

  const BrokerCardSkeleton = () => (
    <Card>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center gap-3">
          <Skeleton className="size-12 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        </div>
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-full" />
        <div className="flex gap-2">
          <Skeleton className="h-8 w-16" />
          <Skeleton className="h-8 w-16" />
        </div>
      </CardContent>
    </Card>
  );

  // ─── List View ───────────────────────────────────────────────
  if (view === 'list') {
    return (
      <div className="space-y-6 p-4 md:p-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">الوسطاء</h1>
            <p className="text-muted-foreground mt-1">إدارة بيانات الوسطاء وعمولاتهم</p>
          </div>
          <Button onClick={openAddForm} className="gap-2 self-start">
            <Plus className="size-4" />
            إضافة وسيط
          </Button>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            placeholder="بحث بالاسم، الهاتف، البريد..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pr-10"
          />
        </div>

        {/* Results Count */}
        <div className="text-sm text-muted-foreground">
          عرض {filteredBrokers.length} من {brokers.length} وسيط
        </div>

        {/* Brokers Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <BrokerCardSkeleton key={i} />
            ))}
          </div>
        ) : filteredBrokers.length === 0 ? (
          <div className="text-center py-16">
            <Briefcase className="size-16 text-muted-foreground/50 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-muted-foreground">لا يوجد وسطاء</h3>
            <p className="text-sm text-muted-foreground mt-1">
              {searchQuery ? 'جرّب تعديل البحث' : 'ابدأ بإضافة أول وسيط'}
            </p>
            {!searchQuery && (
              <Button onClick={openAddForm} className="mt-4 gap-2">
                <Plus className="size-4" />
                إضافة وسيط
              </Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredBrokers.map((broker, i) => (
              <motion.div
                key={broker.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
              >
                <Card className="hover:shadow-md transition-shadow">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-lg shrink-0">
                        {broker.name.charAt(0)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-semibold text-sm truncate">{broker.name}</h3>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Phone className="size-3 shrink-0" />
                          <span className="truncate">{broker.phone}</span>
                        </div>
                      </div>
                    </div>

                    {broker.email && (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Mail className="size-3 shrink-0" />
                        <span className="truncate">{broker.email}</span>
                      </div>
                    )}

                    {broker.address && (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <MapPin className="size-3 shrink-0" />
                        <span className="truncate">{broker.address}</span>
                      </div>
                    )}

                    {/* Stats */}
                    <div className="flex items-center gap-3 text-xs text-muted-foreground pt-2 border-t">
                      <span className="flex items-center gap-1">
                        <TrendingUp className="size-3" />
                        {broker._count?.commissions || broker.commissions?.length || 0} عمولات
                      </span>
                      <Badge variant="secondary" className="text-xs font-medium">
                        عمولة {broker.defaultCommissionRate}%
                      </Badge>
                    </div>

                    {/* Status */}
                    <div className="flex items-center gap-2">
                      <Badge className={BROKER_STATUS_COLORS[broker.status]}>
                        {BROKER_STATUS_LABELS[broker.status]}
                      </Badge>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1 pt-2 border-t">
                      <Button variant="ghost" size="sm" className="gap-1 text-xs flex-1" onClick={() => openAnalyticsView(broker)}>
                        <BarChart3 className="size-3" />
                        عرض
                      </Button>
                      <Button variant="ghost" size="sm" className="gap-1 text-xs flex-1" onClick={() => openEditForm(broker)}>
                        <Edit2 className="size-3" />
                        تعديل
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="gap-1 text-xs text-destructive hover:text-destructive"
                        onClick={() => handleDelete(broker.id)}
                      >
                        <Trash2 className="size-3" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // ─── Form View ───────────────────────────────────────────────
  if (view === 'form') {
    return (
      <div className="space-y-6 p-4 md:p-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={handleBack}>
            <ArrowRight className="size-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">
              {editingBroker ? 'تعديل الوسيط' : 'إضافة وسيط جديد'}
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              {editingBroker ? 'قم بتعديل بيانات الوسيط' : 'أدخل بيانات الوسيط الجديد'}
            </p>
          </div>
        </div>

        {/* Broker Info Card */}
        <Card>
          <CardContent className="p-6">
            <div className="grid gap-4">
              <div className="space-y-2">
                <Label>الاسم *</Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="اسم الوسيط"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>رقم الهاتف *</Label>
                  <Input
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="09xxxxxxxx"
                    dir="ltr"
                  />
                </div>
                <div className="space-y-2">
                  <Label>رقم هاتف ثانوي</Label>
                  <Input
                    value={formData.phone2}
                    onChange={(e) => setFormData({ ...formData, phone2: e.target.value })}
                    placeholder="09xxxxxxxx"
                    dir="ltr"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>البريد الإلكتروني</Label>
                <Input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="email@example.com"
                  dir="ltr"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>العنوان</Label>
                  <Input
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    placeholder="العنوان"
                  />
                </div>
                <div className="space-y-2">
                  <Label>رقم الهوية</Label>
                  <Input
                    value={formData.idNumber}
                    onChange={(e) => setFormData({ ...formData, idNumber: e.target.value })}
                    placeholder="رقم الهوية"
                    dir="ltr"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>نسبة العمولة الافتراضية (%)</Label>
                  <Input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    value={formData.defaultCommissionRate}
                    onChange={(e) => setFormData({ ...formData, defaultCommissionRate: parseFloat(e.target.value) || 0 })}
                    placeholder="2.5"
                    dir="ltr"
                  />
                </div>
                <div className="space-y-2">
                  <Label>الحالة</Label>
                  <Select
                    value={formData.status}
                    onValueChange={(value) => setFormData({ ...formData, status: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">نشط</SelectItem>
                      <SelectItem value="inactive">غير نشط</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label>ملاحظات</Label>
                <Textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="ملاحظات إضافية..."
                  rows={3}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex gap-3">
          <Button variant="outline" onClick={handleBack}>
            إلغاء
          </Button>
          <Button onClick={handleSubmit} disabled={saving}>
            {saving && <Loader2 className="size-4 animate-spin ml-2" />}
            {saving ? 'جاري الحفظ...' : editingBroker ? 'تحديث' : 'إضافة'}
          </Button>
        </div>
      </div>
    );
  }

  // ─── Analytics View ──────────────────────────────────────────
  if (view === 'analytics' && selectedBroker) {
    return (
      <div className="space-y-6 p-4 md:p-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={handleBack}>
            <ArrowRight className="size-5" />
          </Button>
          <div className="flex items-center gap-3 flex-1">
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xl shrink-0">
              {selectedBroker.name.charAt(0)}
            </div>
            <div>
              <h1 className="text-2xl font-bold">{selectedBroker.name}</h1>
              <div className="flex items-center gap-2 mt-1">
                <Badge className={BROKER_STATUS_COLORS[selectedBroker.status]}>
                  {BROKER_STATUS_LABELS[selectedBroker.status]}
                </Badge>
                <span className="text-sm text-muted-foreground">
                  عمولة {selectedBroker.defaultCommissionRate}%
                </span>
              </div>
            </div>
          </div>
          <div className="flex gap-2 shrink-0">
            <Button variant="outline" size="sm" className="gap-2" onClick={() => openEditForm(selectedBroker)}>
              <Edit2 className="size-4" />
              تعديل
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="gap-2 text-destructive hover:text-destructive"
              onClick={() => {
                handleDelete(selectedBroker.id).then(() => {
                  handleBack();
                });
              }}
            >
              <Trash2 className="size-4" />
              حذف
            </Button>
          </div>
        </div>

        {analyticsLoading ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-28 w-full" />
              ))}
            </div>
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-60 w-full" />
          </div>
        ) : (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0 }}
              >
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center shrink-0">
                        <Briefcase className="size-5 text-emerald-600" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">إجمالي العمولات</p>
                        <p className="text-xl font-bold">{brokerAnalytics?.totalCommissions || selectedBroker._count?.commissions || selectedBroker.commissions?.length || 0}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 }}
              >
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center shrink-0">
                        <Clock className="size-5 text-amber-600" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">العمولات المعلقة</p>
                        <p className="text-xl font-bold">{brokerAnalytics?.pendingCommissions || brokerCommissions.filter((c) => c.status === 'pending').length}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
              >
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center shrink-0">
                        <CheckCircle className="size-5 text-emerald-600" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">العمولات المدفوعة</p>
                        <p className="text-xl font-bold">{brokerAnalytics?.paidCommissions || brokerCommissions.filter((c) => c.status === 'paid').length}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
              >
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-violet-100 flex items-center justify-center shrink-0">
                        <DollarSign className="size-5 text-violet-600" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">إجمالي المبلغ</p>
                        <p className="text-lg font-bold leading-tight">
                          {brokerAnalytics?.totalCommissionAmountSYP || 0 > 0 && (
                            <span className="block text-sm">
                              {(brokerAnalytics?.totalCommissionAmountSYP || 0).toLocaleString()} {CURRENCY_SYMBOLS.SYP}
                            </span>
                          )}
                          {(brokerAnalytics?.totalCommissionAmountUSD || 0).toLocaleString()} {CURRENCY_SYMBOLS.USD}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </div>

            {/* Financial Summary Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <DollarSign className="size-5" />
                    ملخص مالي
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid sm:grid-cols-2 gap-6">
                    {/* Currency breakdown */}
                    <div className="space-y-3">
                      <h4 className="text-sm font-medium text-muted-foreground">المدفوعات</h4>
                      <div className="flex items-center justify-between p-3 rounded-lg border">
                        <span className="text-sm">ليرة سورية</span>
                        <span className="font-semibold text-sm" dir="ltr">
                          {(brokerAnalytics?.totalCommissionAmountSYP || 0).toLocaleString()} {CURRENCY_SYMBOLS.SYP}
                        </span>
                      </div>
                      <div className="flex items-center justify-between p-3 rounded-lg border">
                        <span className="text-sm">دولار أمريكي</span>
                        <span className="font-semibold text-sm" dir="ltr">
                          {(brokerAnalytics?.totalCommissionAmountUSD || 0).toLocaleString()} {CURRENCY_SYMBOLS.USD}
                        </span>
                      </div>
                    </div>

                    {/* Deal breakdown */}
                    <div className="space-y-3">
                      <h4 className="text-sm font-medium text-muted-foreground">أنواع الصفقات</h4>
                      <div className="flex items-center justify-between p-3 rounded-lg border">
                        <div className="flex items-center gap-2">
                          <Building2 className="size-4 text-muted-foreground" />
                          <span className="text-sm">صفقات البيع</span>
                        </div>
                        <Badge className={PROCESS_TYPE_COLORS.sell}>
                          {brokerAnalytics?.sellCount || brokerCommissions.filter((c) => c.processType === 'sell').length}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between p-3 rounded-lg border">
                        <div className="flex items-center gap-2">
                          <Building2 className="size-4 text-muted-foreground" />
                          <span className="text-sm">صفقات الإيجار</span>
                        </div>
                        <Badge className={PROCESS_TYPE_COLORS.rent}>
                          {brokerAnalytics?.rentCount || brokerCommissions.filter((c) => c.processType === 'rent').length}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Commissions List Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="size-5" />
                    سجل العمولات
                    <Badge variant="secondary" className="mr-auto">
                      {brokerCommissions.length}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {brokerCommissions.length > 0 ? (
                    <div className="space-y-2 max-h-96 overflow-y-auto">
                      {[...brokerCommissions]
                        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                        .map((commission) => (
                          <div key={commission.id} className="flex items-center gap-4 p-3 rounded-lg border text-sm hover:bg-muted/50 transition-colors">
                            {/* Date */}
                            <div className="shrink-0 text-center w-12">
                              <p className="text-xs text-muted-foreground">
                                {new Date(commission.date).toLocaleDateString('ar-SY', { day: 'numeric', month: 'short' })}
                              </p>
                            </div>

                            {/* Entity type icon */}
                            <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                              {commission.entityType === 'property' ? (
                                <Building2 className="size-4 text-primary" />
                              ) : (
                                <Car className="size-4 text-primary" />
                              )}
                            </div>

                            {/* Process type badge */}
                            <Badge className={`${PROCESS_TYPE_COLORS[commission.processType]} shrink-0`}>
                              {PROCESS_TYPE_LABELS[commission.processType]}
                            </Badge>

                            {/* Amount info */}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-xs text-muted-foreground">المبلغ:</span>
                                <span className="font-medium text-xs" dir="ltr">
                                  {commission.totalAmount.toLocaleString()} {CURRENCY_SYMBOLS[commission.currency]}
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="text-xs text-muted-foreground">العمولة:</span>
                                <span className="font-medium text-xs" dir="ltr">
                                  {commission.commissionRate}% = {commission.commissionAmount.toLocaleString()} {CURRENCY_SYMBOLS[commission.currency]}
                                </span>
                              </div>
                            </div>

                            {/* Status badge */}
                            <Badge className={`${COMMISSION_STATUS_COLORS[commission.status]} shrink-0`}>
                              {COMMISSION_STATUS_LABELS[commission.status]}
                            </Badge>
                          </div>
                        ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <TrendingUp className="size-12 text-muted-foreground/50 mx-auto mb-3" />
                      <p className="text-sm text-muted-foreground">لا توجد عمولات مسجلة لهذا الوسيط</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </>
        )}
      </div>
    );
  }

  // Fallback — should never reach here
  return null;
}
