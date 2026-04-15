'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Users,
  Search,
  Plus,
  Edit2,
  Trash2,
  Eye,
  Phone,
  Mail,
  MapPin,
  FileText,
  ArrowRight,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { CONTRACT_STATUS_LABELS, CONTRACT_STATUS_COLORS } from '@/lib/constants';
import type { Customer } from '@/lib/types';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';

type ViewMode = 'list' | 'form' | 'detail';

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [view, setView] = useState<ViewMode>('list');

  // Form & detail states
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [saving, setSaving] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    phone2: '',
    email: '',
    address: '',
    idNumber: '',
    notes: '',
  });

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/customers');
      if (res.ok) {
        const data = await res.json();
        setCustomers(Array.isArray(data) ? data : data.data || []);
      }
    } catch {
      toast.error('فشل في تحميل بيانات العملاء');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredCustomers = customers.filter((c) => {
    if (!searchQuery) return true;
    return (
      c.name.includes(searchQuery) ||
      c.phone.includes(searchQuery) ||
      c.phone2?.includes(searchQuery) ||
      c.email?.includes(searchQuery) ||
      c.address?.includes(searchQuery)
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
      notes: '',
    });
    setEditingCustomer(null);
  };

  const openAddForm = () => {
    resetForm();
    setView('form');
  };

  const openEditForm = (customer: Customer) => {
    setEditingCustomer(customer);
    setFormData({
      name: customer.name,
      phone: customer.phone,
      phone2: customer.phone2 || '',
      email: customer.email || '',
      address: customer.address || '',
      idNumber: customer.idNumber || '',
      notes: customer.notes || '',
    });
    setView('form');
  };

  const openDetailView = async (customer: Customer) => {
    setSelectedCustomer(customer);
    try {
      const res = await fetch(`/api/customers/${customer.id}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedCustomer(data.data || data);
      }
    } catch {
      // Use local data
    }
    setView('detail');
  };

  const handleSubmit = async () => {
    if (!formData.name || !formData.phone) {
      toast.error('يرجى إدخال الاسم ورقم الهاتف على الأقل');
      return;
    }

    try {
      setSaving(true);
      const url = editingCustomer ? `/api/customers/${editingCustomer.id}` : '/api/customers';
      const method = editingCustomer ? 'PUT' : 'POST';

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
        toast.success(editingCustomer ? 'تم تحديث بيانات العميل بنجاح' : 'تم إضافة العميل بنجاح');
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
    if (!confirm('هل أنت متأكد من حذف هذا العميل؟')) return;
    try {
      const res = await fetch(`/api/customers/${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('تم حذف العميل بنجاح');
        fetchData();
      } else {
        toast.error('فشل في حذف العميل');
      }
    } catch {
      toast.error('فشل في حذف العميل');
    }
  };

  const CustomerCardSkeleton = () => (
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

  // ===================== LIST VIEW =====================
  if (view === 'list') {
    return (
      <div className="space-y-6 p-4 md:p-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">العملاء</h1>
            <p className="text-muted-foreground mt-1">إدارة بيانات العملاء والمستأجرين</p>
          </div>
          <Button onClick={openAddForm} className="gap-2 self-start">
            <Plus className="size-4" />
            إضافة عميل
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
          عرض {filteredCustomers.length} من {customers.length} عميل
        </div>

        {/* Customers Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <CustomerCardSkeleton key={i} />
            ))}
          </div>
        ) : filteredCustomers.length === 0 ? (
          <div className="text-center py-16">
            <Users className="size-16 text-muted-foreground/50 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-muted-foreground">لا يوجد عملاء</h3>
            <p className="text-sm text-muted-foreground mt-1">
              {searchQuery ? 'جرّب تعديل البحث' : 'ابدأ بإضافة أول عميل'}
            </p>
            {!searchQuery && (
              <Button onClick={openAddForm} className="mt-4 gap-2">
                <Plus className="size-4" />
                إضافة عميل
              </Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredCustomers.map((customer, i) => (
              <motion.div
                key={customer.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
              >
                <Card className="hover:shadow-md transition-shadow">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-sky-100 flex items-center justify-center text-sky-700 font-bold text-lg shrink-0">
                        {customer.name.charAt(0)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-semibold text-sm truncate">{customer.name}</h3>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Phone className="size-3 shrink-0" />
                          <span className="truncate">{customer.phone}</span>
                        </div>
                      </div>
                    </div>

                    {customer.email && (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Mail className="size-3 shrink-0" />
                        <span className="truncate">{customer.email}</span>
                      </div>
                    )}

                    {customer.address && (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <MapPin className="size-3 shrink-0" />
                        <span className="truncate">{customer.address}</span>
                      </div>
                    )}

                    {/* Contracts count */}
                    <div className="flex items-center gap-2 text-xs text-muted-foreground pt-2 border-t">
                      <FileText className="size-3" />
                      <span>{customer.contracts?.length || 0} عقد</span>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1 pt-2 border-t">
                      <Button variant="ghost" size="sm" className="gap-1 text-xs flex-1" onClick={() => openDetailView(customer)}>
                        <Eye className="size-3" />
                        عرض
                      </Button>
                      <Button variant="ghost" size="sm" className="gap-1 text-xs flex-1" onClick={() => openEditForm(customer)}>
                        <Edit2 className="size-3" />
                        تعديل
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="gap-1 text-xs text-destructive hover:text-destructive"
                        onClick={() => handleDelete(customer.id)}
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

  // ===================== FORM VIEW =====================
  if (view === 'form') {
    return (
      <div className="space-y-6 p-4 md:p-6">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              setView('list');
              resetForm();
            }}
          >
            <ArrowRight className="size-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">
              {editingCustomer ? 'تعديل العميل' : 'إضافة عميل جديد'}
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              {editingCustomer ? 'قم بتعديل بيانات العميل' : 'أدخل بيانات العميل الجديد'}
            </p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>بيانات العميل</CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="grid gap-4">
              <div className="space-y-2">
                <Label>الاسم *</Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="اسم العميل"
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

        <div className="flex gap-3">
          <Button
            variant="outline"
            onClick={() => {
              setView('list');
              resetForm();
            }}
          >
            إلغاء
          </Button>
          <Button onClick={handleSubmit} disabled={saving}>
            {saving ? 'جاري الحفظ...' : editingCustomer ? 'تحديث' : 'إضافة'}
          </Button>
        </div>
      </div>
    );
  }

  // ===================== DETAIL VIEW =====================
  if (view === 'detail') {
    return (
      <div className="space-y-6 p-4 md:p-6">
        {/* Back button & header */}
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              setView('list');
              setSelectedCustomer(null);
            }}
          >
            <ArrowRight className="size-5" />
          </Button>
          {selectedCustomer && (
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-sky-100 flex items-center justify-center text-sky-700 font-bold text-lg">
                {selectedCustomer.name.charAt(0)}
              </div>
              <div>
                <h1 className="text-2xl font-bold">{selectedCustomer.name}</h1>
                <p className="text-muted-foreground text-sm mt-0.5">بيانات العميل التفصيلية</p>
              </div>
            </div>
          )}
        </div>

        {selectedCustomer && (
          <>
            {/* Customer Info Card */}
            <Card>
              <CardHeader>
                <CardTitle>المعلومات الأساسية</CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex items-center gap-2">
                    <Phone className="size-4 text-muted-foreground shrink-0" />
                    <span className="text-sm">{selectedCustomer.phone}</span>
                  </div>
                  {selectedCustomer.phone2 && (
                    <div className="flex items-center gap-2">
                      <Phone className="size-4 text-muted-foreground shrink-0" />
                      <span className="text-sm">{selectedCustomer.phone2}</span>
                    </div>
                  )}
                  {selectedCustomer.email && (
                    <div className="flex items-center gap-2">
                      <Mail className="size-4 text-muted-foreground shrink-0" />
                      <span className="text-sm" dir="ltr">{selectedCustomer.email}</span>
                    </div>
                  )}
                  {selectedCustomer.address && (
                    <div className="flex items-center gap-2">
                      <MapPin className="size-4 text-muted-foreground shrink-0" />
                      <span className="text-sm">{selectedCustomer.address}</span>
                    </div>
                  )}
                  {selectedCustomer.idNumber && (
                    <div className="flex items-center gap-2">
                      <FileText className="size-4 text-muted-foreground shrink-0" />
                      <span className="text-sm">رقم الهوية: {selectedCustomer.idNumber}</span>
                    </div>
                  )}
                </div>

                {selectedCustomer.notes && (
                  <div className="mt-4 pt-4 border-t">
                    <Label className="text-muted-foreground">ملاحظات</Label>
                    <p className="text-sm mt-1 whitespace-pre-wrap">{selectedCustomer.notes}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Contracts History Card */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="size-4" />
                  سجل العقود ({selectedCustomer.contracts?.length || 0})
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                {selectedCustomer.contracts && selectedCustomer.contracts.length > 0 ? (
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {selectedCustomer.contracts.map((contract) => (
                      <div
                        key={contract.id}
                        className="flex items-center justify-between p-3 rounded-lg border text-sm"
                      >
                        <div>
                          <div className="font-medium">عقد #{contract.contractNumber}</div>
                          <div className="text-xs text-muted-foreground">
                            {contract.property?.title || contract.car?.title}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge className={CONTRACT_STATUS_COLORS[contract.status]}>
                            {CONTRACT_STATUS_LABELS[contract.status]}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {format(new Date(contract.startDate), 'yyyy/MM/dd', { locale: ar })}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    لا توجد عقود لهذا العميل
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => openEditForm(selectedCustomer)}
                className="gap-2"
              >
                <Edit2 className="size-4" />
                تعديل بيانات العميل
              </Button>
              <Button
                variant="destructive"
                onClick={() => {
                  handleDelete(selectedCustomer.id).then(() => {
                    setView('list');
                    setSelectedCustomer(null);
                  });
                }}
                className="gap-2"
              >
                <Trash2 className="size-4" />
                حذف العميل
              </Button>
            </div>
          </>
        )}
      </div>
    );
  }

  return null;
}
