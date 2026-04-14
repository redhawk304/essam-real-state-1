'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileText,
  Search,
  Plus,
  Eye,
  Filter,
  Calendar,
  User,
  Building2,
  Car,
  Ban,
  XCircle,
  CreditCard,
  ArrowRight,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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
import {
  CONTRACT_TYPE_LABELS,
  CONTRACT_STATUS_LABELS,
  CONTRACT_STATUS_COLORS,
  CURRENCY_SYMBOLS,
  CURRENCY_LABELS,
  PAYMENT_STATUS_LABELS,
  PAYMENT_STATUS_COLORS,
} from '@/lib/constants';
import type {
  RentalContract,
  Property,
  Car as CarType,
  Customer,
  Owner,
  Payment,
  ContractType,
  ContractStatus,
  Currency,
} from '@/lib/types';
import { DocumentUploader } from '@/components/shared/document-uploader';
import { MediaUploader } from '@/components/shared/media-uploader';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';

export default function ContractsPage() {
  const [view, setView] = useState<'list' | 'form' | 'detail'>('list');
  const [contracts, setContracts] = useState<RentalContract[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [cars, setCars] = useState<CarType[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [owners, setOwners] = useState<Owner[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');
  const [showFilters, setShowFilters] = useState(false);

  const [selectedContract, setSelectedContract] = useState<RentalContract | null>(null);
  const [saving, setSaving] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    contractType: 'property' as ContractType,
    propertyId: '',
    carId: '',
    customerId: '',
    ownerId: '',
    startDate: '',
    endDate: '',
    monthlyAmount: '',
    currency: 'SYP' as Currency,
    depositAmount: '',
    depositCurrency: 'SYP' as Currency,
    notes: '',
  });

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [contractsRes, propsRes, carsRes, custRes, ownRes] = await Promise.all([
        fetch('/api/contracts'),
        fetch('/api/properties'),
        fetch('/api/cars'),
        fetch('/api/customers'),
        fetch('/api/owners'),
      ]);
      if (contractsRes.ok) {
        const data = await contractsRes.json();
        setContracts(Array.isArray(data) ? data : data.data || []);
      }
      if (propsRes.ok) {
        const data = await propsRes.json();
        setProperties(Array.isArray(data) ? data : data.data || []);
      }
      if (carsRes.ok) {
        const data = await carsRes.json();
        setCars(Array.isArray(data) ? data : data.data || []);
      }
      if (custRes.ok) {
        const data = await custRes.json();
        setCustomers(Array.isArray(data) ? data : data.data || []);
      }
      if (ownRes.ok) {
        const data = await ownRes.json();
        setOwners(Array.isArray(data) ? data : data.data || []);
      }
    } catch {
      toast.error('فشل في تحميل بيانات العقود');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredContracts = contracts.filter((c) => {
    const matchSearch =
      !searchQuery ||
      c.contractNumber.includes(searchQuery) ||
      c.customer?.name.includes(searchQuery) ||
      c.owner?.name.includes(searchQuery) ||
      c.property?.title.includes(searchQuery) ||
      c.car?.title.includes(searchQuery);
    const matchStatus = filterStatus === 'all' || c.status === filterStatus;
    const matchType = filterType === 'all' || c.contractType === filterType;
    return matchSearch && matchStatus && matchType;
  });

  const formatPrice = (amount: number, currency: Currency) => {
    return `${amount.toLocaleString('ar-SY')} ${CURRENCY_SYMBOLS[currency] || currency}`;
  };

  const resetForm = () => {
    setFormData({
      contractType: 'property',
      propertyId: '',
      carId: '',
      customerId: '',
      ownerId: '',
      startDate: '',
      endDate: '',
      monthlyAmount: '',
      currency: 'SYP',
      depositAmount: '',
      depositCurrency: 'SYP',
      notes: '',
    });
  };

  const openDetailView = async (contract: RentalContract) => {
    setSelectedContract(contract);
    try {
      const res = await fetch(`/api/contracts/${contract.id}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedContract(data);
      }
    } catch {
      // Use local data
    }
    setView('detail');
  };

  const handleSubmit = async () => {
    const requiredFields = formData.contractType === 'property'
      ? formData.propertyId && formData.customerId && formData.ownerId && formData.startDate && formData.endDate && formData.monthlyAmount
      : formData.carId && formData.customerId && formData.ownerId && formData.startDate && formData.endDate && formData.monthlyAmount;

    if (!requiredFields) {
      toast.error('يرجى ملء جميع الحقول المطلوبة');
      return;
    }

    try {
      setSaving(true);
      const body: Record<string, unknown> = {
        contractType: formData.contractType,
        customerId: formData.customerId,
        ownerId: formData.ownerId,
        startDate: formData.startDate,
        endDate: formData.endDate,
        monthlyAmount: Number(formData.monthlyAmount),
        currency: formData.currency,
        depositAmount: formData.depositAmount ? Number(formData.depositAmount) : 0,
        depositCurrency: formData.depositCurrency,
        notes: formData.notes || undefined,
      };

      if (formData.contractType === 'property') {
        body.propertyId = formData.propertyId;
      } else {
        body.carId = formData.carId;
      }

      const res = await fetch('/api/contracts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        toast.success('تم إنشاء العقد بنجاح');
        resetForm();
        setView('list');
        fetchData();
      } else {
        const err = await res.json();
        toast.error(err.error || 'حدث خطأ أثناء الحفظ');
      }
    } catch {
      toast.error('فشل في إنشاء العقد');
    } finally {
      setSaving(false);
    }
  };

  const handleEndContract = async (contract: RentalContract) => {
    if (!confirm('هل أنت متأكد من إنهاء هذا العقد؟')) return;
    try {
      const res = await fetch(`/api/contracts/${contract.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...contract, status: 'expired' }),
      });
      if (res.ok) {
        toast.success('تم إنهاء العقد بنجاح');
        setView('list');
        fetchData();
      } else {
        toast.error('فشل في إنهاء العقد');
      }
    } catch {
      toast.error('فشل في إنهاء العقد');
    }
  };

  const handleCancelContract = async (contract: RentalContract) => {
    if (!confirm('هل أنت متأكد من إلغاء هذا العقد؟')) return;
    try {
      const res = await fetch(`/api/contracts/${contract.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...contract, status: 'cancelled' }),
      });
      if (res.ok) {
        toast.success('تم إلغاء العقد بنجاح');
        setView('list');
        fetchData();
      } else {
        toast.error('فشل في إلغاء العقد');
      }
    } catch {
      toast.error('فشل في إلغاء العقد');
    }
  };

  const ContractCardSkeleton = () => (
    <Card>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-6 w-16" />
        </div>
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-full" />
        <div className="flex gap-2">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-20" />
        </div>
      </CardContent>
    </Card>
  );

  // Available items for contracts
  const availableProperties = properties.filter((p) => p.status === 'available_for_rent');
  const availableCars = cars.filter((c) => c.status === 'available_for_rent');

  return (
    <div className="space-y-6 p-4 md:p-6">
      <AnimatePresence mode="wait">
        {/* ========== LIST VIEW ========== */}
        {view === 'list' && (
          <motion.div
            key="list"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            {/* Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h1 className="text-2xl md:text-3xl font-bold">العقود</h1>
                <p className="text-muted-foreground mt-1">إدارة عقود الإيجار</p>
              </div>
              <Button onClick={() => { resetForm(); setView('form'); }} className="gap-2 self-start">
                <Plus className="size-4" />
                إنشاء عقد
              </Button>
            </div>

            {/* Search and Filters */}
            <div className="space-y-3">
              <div className="flex gap-3">
                <div className="relative flex-1">
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                  <Input
                    placeholder="بحث برقم العقد، العميل، المالك..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pr-10"
                  />
                </div>
                <Button variant="outline" size="icon" onClick={() => setShowFilters(!showFilters)}>
                  <Filter className="size-4" />
                </Button>
              </div>

              <AnimatePresence>
                {showFilters && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="flex flex-wrap gap-3 p-4 rounded-lg border bg-accent/30">
                      <Select value={filterStatus} onValueChange={setFilterStatus}>
                        <SelectTrigger className="w-[140px]">
                          <SelectValue placeholder="الحالة" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">كل الحالات</SelectItem>
                          {(Object.entries(CONTRACT_STATUS_LABELS) as [ContractStatus, string][]).map(([key, label]) => (
                            <SelectItem key={key} value={key}>{label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Select value={filterType} onValueChange={setFilterType}>
                        <SelectTrigger className="w-[140px]">
                          <SelectValue placeholder="النوع" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">كل الأنواع</SelectItem>
                          {(Object.entries(CONTRACT_TYPE_LABELS) as [ContractType, string][]).map(([key, label]) => (
                            <SelectItem key={key} value={key}>{label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Results Count */}
            <div className="text-sm text-muted-foreground">
              عرض {filteredContracts.length} من {contracts.length} عقد
            </div>

            {/* Contracts List */}
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <ContractCardSkeleton key={i} />
                ))}
              </div>
            ) : filteredContracts.length === 0 ? (
              <div className="text-center py-16">
                <FileText className="size-16 text-muted-foreground/50 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-muted-foreground">لا توجد عقود</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  {searchQuery || filterStatus !== 'all' || filterType !== 'all'
                    ? 'جرّب تعديل عوامل التصفية'
                    : 'ابدأ بإنشاء أول عقد'}
                </p>
                {!searchQuery && filterStatus === 'all' && filterType === 'all' && (
                  <Button onClick={() => { resetForm(); setView('form'); }} className="mt-4 gap-2">
                    <Plus className="size-4" />
                    إنشاء عقد
                  </Button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredContracts.map((contract, i) => (
                  <motion.div
                    key={contract.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.03 }}
                  >
                    <Card className="hover:shadow-md transition-shadow">
                      <CardContent className="p-4 space-y-3">
                        {/* Header */}
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            {contract.contractType === 'property' ? (
                              <Building2 className="size-4 text-primary" />
                            ) : (
                              <Car className="size-4 text-primary" />
                            )}
                            <span className="font-semibold text-sm">عقد #{contract.contractNumber}</span>
                          </div>
                          <Badge className={CONTRACT_STATUS_COLORS[contract.status]}>
                            {CONTRACT_STATUS_LABELS[contract.status]}
                          </Badge>
                        </div>

                        {/* Item */}
                        <div className="text-sm text-muted-foreground">
                          {contract.property?.title || contract.car?.title || '—'}
                        </div>

                        {/* Customer & Owner */}
                        <div className="space-y-1 text-xs">
                          <div className="flex items-center gap-1 text-muted-foreground">
                            <User className="size-3" />
                            <span>العميل: {contract.customer?.name || '—'}</span>
                          </div>
                          <div className="flex items-center gap-1 text-muted-foreground">
                            <User className="size-3" />
                            <span>المالك: {contract.owner?.name || '—'}</span>
                          </div>
                        </div>

                        {/* Dates */}
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Calendar className="size-3" />
                          <span>
                            {format(new Date(contract.startDate), 'yyyy/MM/dd', { locale: ar })} — {format(new Date(contract.endDate), 'yyyy/MM/dd', { locale: ar })}
                          </span>
                        </div>

                        {/* Amount */}
                        <div className="flex items-center justify-between pt-2 border-t">
                          <div className="flex items-center gap-1">
                            <CreditCard className="size-3 text-muted-foreground" />
                            <span className="text-xs text-muted-foreground">القيمة الشهرية</span>
                          </div>
                          <span className="font-bold text-sm">
                            {formatPrice(contract.monthlyAmount, contract.currency)}
                          </span>
                        </div>

                        {/* View Button */}
                        <Button
                          variant="ghost"
                          size="sm"
                          className="w-full gap-1 text-xs"
                          onClick={() => openDetailView(contract)}
                        >
                          <Eye className="size-3" />
                          عرض التفاصيل
                        </Button>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* ========== FORM VIEW ========== */}
        {view === 'form' && (
          <motion.div
            key="form"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            {/* Header with Back button */}
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" onClick={() => { setView('list'); resetForm(); }}>
                <ArrowRight className="size-5" />
              </Button>
              <div>
                <h1 className="text-2xl font-bold">إنشاء عقد إيجار جديد</h1>
                <p className="text-sm text-muted-foreground">أدخل بيانات العقد الجديد</p>
              </div>
            </div>

            {/* Contract Form */}
            <Card>
              <CardContent className="p-6">
                <div className="grid gap-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>نوع العقد *</Label>
                      <Select value={formData.contractType} onValueChange={(v: ContractType) => setFormData({ ...formData, contractType: v })}>
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {(Object.entries(CONTRACT_TYPE_LABELS) as [ContractType, string][]).map(([key, label]) => (
                            <SelectItem key={key} value={key}>{label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>العميل *</Label>
                      <Select value={formData.customerId} onValueChange={(v) => setFormData({ ...formData, customerId: v })}>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="اختر العميل" />
                        </SelectTrigger>
                        <SelectContent>
                          {customers.map((c) => (
                            <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Item selection */}
                  {formData.contractType === 'property' ? (
                    <div className="space-y-2">
                      <Label>العقار *</Label>
                      <Select value={formData.propertyId} onValueChange={(v) => {
                        const prop = properties.find((p) => p.id === v);
                        setFormData({
                          ...formData,
                          propertyId: v,
                          carId: '',
                          ownerId: prop?.ownerId || '',
                        });
                      }}>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="اختر العقار" />
                        </SelectTrigger>
                        <SelectContent>
                          {availableProperties.map((p) => (
                            <SelectItem key={p.id} value={p.id}>
                              {p.title} — {p.city}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <Label>السيارة *</Label>
                      <Select value={formData.carId} onValueChange={(v) => {
                        const car = cars.find((c) => c.id === v);
                        setFormData({
                          ...formData,
                          carId: v,
                          propertyId: '',
                          ownerId: car?.ownerId || '',
                        });
                      }}>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="اختر السيارة" />
                        </SelectTrigger>
                        <SelectContent>
                          {availableCars.map((c) => (
                            <SelectItem key={c.id} value={c.id}>
                              {c.title} — {c.make} {c.model}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {/* Owner */}
                  <div className="space-y-2">
                    <Label>المالك *</Label>
                    <Select value={formData.ownerId} onValueChange={(v) => setFormData({ ...formData, ownerId: v })}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="اختر المالك" />
                      </SelectTrigger>
                      <SelectContent>
                        {owners.map((o) => (
                          <SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Dates */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>تاريخ البداية *</Label>
                      <Input
                        type="date"
                        value={formData.startDate}
                        onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                        dir="ltr"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>تاريخ النهاية *</Label>
                      <Input
                        type="date"
                        value={formData.endDate}
                        onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                        dir="ltr"
                      />
                    </div>
                  </div>

                  {/* Amounts */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div className="space-y-2 col-span-1">
                      <Label>القيمة الشهرية *</Label>
                      <Input
                        type="number"
                        value={formData.monthlyAmount}
                        onChange={(e) => setFormData({ ...formData, monthlyAmount: e.target.value })}
                        placeholder="0"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>العملة</Label>
                      <Select value={formData.currency} onValueChange={(v: Currency) => setFormData({ ...formData, currency: v })}>
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {(Object.entries(CURRENCY_LABELS) as [Currency, string][]).map(([key, label]) => (
                            <SelectItem key={key} value={key}>{label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>عقدة التأمين</Label>
                      <Input
                        type="number"
                        value={formData.depositAmount}
                        onChange={(e) => setFormData({ ...formData, depositAmount: e.target.value })}
                        placeholder="0"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>عملة التأمين</Label>
                      <Select value={formData.depositCurrency} onValueChange={(v: Currency) => setFormData({ ...formData, depositCurrency: v })}>
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {(Object.entries(CURRENCY_LABELS) as [Currency, string][]).map(([key, label]) => (
                            <SelectItem key={key} value={key}>{label}</SelectItem>
                          ))}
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

            {/* Documents Section */}
            <Card>
              <CardHeader>
                <CardTitle>وثائق العقد</CardTitle>
              </CardHeader>
              <CardContent>
                <DocumentUploader entityType="contract" entityId={undefined} />
              </CardContent>
            </Card>

            {/* Media Section */}
            <Card>
              <CardHeader>
                <CardTitle>وسائط العقد</CardTitle>
              </CardHeader>
              <CardContent>
                <MediaUploader
                  entityType={formData.contractType}
                  entityId={undefined}
                />
              </CardContent>
            </Card>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => { setView('list'); resetForm(); }}>إلغاء</Button>
              <Button onClick={handleSubmit} disabled={saving}>
                {saving ? 'جاري الحفظ...' : 'إنشاء العقد'}
              </Button>
            </div>
          </motion.div>
        )}

        {/* ========== DETAIL VIEW ========== */}
        {view === 'detail' && selectedContract && (
          <motion.div
            key="detail"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            {/* Header with Back button */}
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" onClick={() => setView('list')}>
                <ArrowRight className="size-5" />
              </Button>
              <div className="flex items-center gap-3 flex-1">
                <div>
                  <h1 className="text-2xl font-bold flex items-center gap-2">
                    {selectedContract.contractType === 'property' ? (
                      <Building2 className="size-5" />
                    ) : (
                      <Car className="size-5" />
                    )}
                    عقد #{selectedContract.contractNumber}
                  </h1>
                  <div className="flex items-center gap-2 mt-1">
                    <p className="text-sm text-muted-foreground">
                      {CONTRACT_TYPE_LABELS[selectedContract.contractType]}
                    </p>
                    <Badge className={CONTRACT_STATUS_COLORS[selectedContract.status]}>
                      {CONTRACT_STATUS_LABELS[selectedContract.status]}
                    </Badge>
                  </div>
                </div>
              </div>
            </div>

            {/* Contract Info */}
            <Card>
              <CardHeader>
                <CardTitle>تفاصيل العقد</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid sm:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">العنصر</span>
                      <span className="text-sm font-medium">
                        {selectedContract.property?.title || selectedContract.car?.title || '—'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">العميل</span>
                      <span className="text-sm">{selectedContract.customer?.name || '—'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">المالك</span>
                      <span className="text-sm">{selectedContract.owner?.name || '—'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">تاريخ البداية</span>
                      <span className="text-sm">
                        {format(new Date(selectedContract.startDate), 'yyyy/MM/dd', { locale: ar })}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">تاريخ النهاية</span>
                      <span className="text-sm">
                        {format(new Date(selectedContract.endDate), 'yyyy/MM/dd', { locale: ar })}
                      </span>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">القيمة الشهرية</span>
                      <span className="text-sm font-bold">
                        {formatPrice(selectedContract.monthlyAmount, selectedContract.currency)}
                      </span>
                    </div>
                    {selectedContract.depositAmount > 0 && (
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">عقدة التأمين</span>
                        <span className="text-sm">
                          {formatPrice(selectedContract.depositAmount, selectedContract.depositCurrency)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {selectedContract.notes && (
                  <div className="pt-4 mt-4 border-t">
                    <Label className="text-muted-foreground">ملاحظات</Label>
                    <p className="text-sm mt-1 whitespace-pre-wrap">{selectedContract.notes}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Payment Schedule */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="size-4" />
                  جدول الدفعات
                </CardTitle>
              </CardHeader>
              <CardContent>
                {selectedContract.payments && selectedContract.payments.length > 0 ? (
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {selectedContract.payments.map((payment: Payment) => (
                      <div key={payment.id} className="flex items-center justify-between p-3 rounded-lg border text-sm">
                        <div>
                          <span className="font-medium">{formatPrice(payment.amount, payment.currency)}</span>
                          <span className="text-xs text-muted-foreground mr-2">
                            {format(new Date(payment.dueDate), 'yyyy/MM/dd', { locale: ar })}
                          </span>
                        </div>
                        <Badge className={PAYMENT_STATUS_COLORS[payment.status]}>
                          {PAYMENT_STATUS_LABELS[payment.status]}
                        </Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    لا توجد مدفوعات مسجلة لهذا العقد
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Documents */}
            <Card>
              <CardHeader>
                <CardTitle>وثائق العقد</CardTitle>
              </CardHeader>
              <CardContent>
                <DocumentUploader entityType="contract" entityId={selectedContract.id} />
              </CardContent>
            </Card>

            {/* Actions */}
            {selectedContract.status === 'active' && (
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  className="gap-2"
                  onClick={() => handleEndContract(selectedContract)}
                >
                  <Ban className="size-4" />
                  إنهاء العقد
                </Button>
                <Button
                  variant="destructive"
                  className="gap-2"
                  onClick={() => handleCancelContract(selectedContract)}
                >
                  <XCircle className="size-4" />
                  إلغاء العقد
                </Button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
