'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CreditCard,
  Search,
  Plus,
  Filter,
  CheckCircle,
  Clock,
  AlertTriangle,
  Calendar,
  FileText,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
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
import {
  PAYMENT_STATUS_LABELS,
  PAYMENT_STATUS_COLORS,
  CURRENCY_SYMBOLS,
  CURRENCY_LABELS,
} from '@/lib/constants';
import type { Payment, PaymentStatus, Currency, RentalContract } from '@/lib/types';
import { toast } from 'sonner';
import { useAppStore } from '@/store/app-store';
import { format, isPast, parseISO } from 'date-fns';
import { ar } from 'date-fns/locale';

export default function PaymentsPage() {
  const { pendingAction, setPendingAction } = useAppStore();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [contracts, setContracts] = useState<RentalContract[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterContract, setFilterContract] = useState<string>('all');
  const [showFilters, setShowFilters] = useState(false);
  const [saving, setSaving] = useState(false);

  // Dialog states
  const [showAddDialog, setShowAddDialog] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    contractId: '',
    amount: '',
    currency: 'SYP' as Currency,
    dueDate: '',
    notes: '',
  });

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [paymentsRes, contractsRes] = await Promise.all([
        fetch('/api/payments'),
        fetch('/api/contracts'),
      ]);
      if (paymentsRes.ok) {
        const data = await paymentsRes.json();
        setPayments(Array.isArray(data) ? data : data.data || []);
      }
      if (contractsRes.ok) {
        const data = await contractsRes.json();
        setContracts(Array.isArray(data) ? data : data.data || []);
      }
    } catch {
      toast.error('فشل في تحميل بيانات المدفوعات');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredPayments = payments.filter((p) => {
    const matchSearch =
      !searchQuery ||
      p.contract?.contractNumber?.includes(searchQuery) ||
      p.contract?.customer?.name?.includes(searchQuery);
    const matchStatus = filterStatus === 'all' || p.status === filterStatus;
    const matchContract = filterContract === 'all' || p.contractId === filterContract;
    return matchSearch && matchStatus && matchContract;
  });

  // Sort: overdue first, then pending, then by due date
  const sortedPayments = [...filteredPayments].sort((a, b) => {
    const statusOrder = { overdue: 0, pending: 1, paid: 2 };
    const statusDiff = statusOrder[a.status] - statusOrder[b.status];
    if (statusDiff !== 0) return statusDiff;
    return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
  });

  const formatPrice = (amount: number, currency: Currency) => {
    return `${amount.toLocaleString()} ${CURRENCY_SYMBOLS[currency] || currency}`;
  };

  const resetForm = () => {
    setFormData({
      contractId: '',
      amount: '',
      currency: 'SYP',
      dueDate: '',
      notes: '',
    });
  };

  // Handle pending action (e.g. "add" from dashboard quick actions)
  useEffect(() => {
    if (pendingAction && pendingAction.page === 'payments' && pendingAction.action === 'add') {
      resetForm();
      setShowAddDialog(true);
      setPendingAction(null);
    }
  }, [pendingAction, setPendingAction]);

  const handleSubmit = async () => {
    if (!formData.contractId || !formData.amount || !formData.dueDate) {
      toast.error('يرجى ملء جميع الحقول المطلوبة');
      return;
    }

    try {
      setSaving(true);
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contractId: formData.contractId,
          amount: Number(formData.amount),
          currency: formData.currency,
          dueDate: formData.dueDate,
          notes: formData.notes || undefined,
        }),
      });

      if (res.ok) {
        toast.success('تم إضافة الدفعة بنجاح');
        setShowAddDialog(false);
        resetForm();
        fetchData();
      } else {
        const err = await res.json();
        toast.error(err.error || 'حدث خطأ أثناء الحفظ');
      }
    } catch {
      toast.error('فشل في حفظ الدفعة');
    } finally {
      setSaving(false);
    }
  };

  const handleMarkAsPaid = async (payment: Payment) => {
    try {
      const res = await fetch(`/api/payments/${payment.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...payment,
          status: 'paid',
          paidDate: new Date().toISOString(),
        }),
      });

      if (res.ok) {
        toast.success('تم تسجيل الدفعة كمدفوعة');
        fetchData();
      } else {
        toast.error('فشل في تحديث حالة الدفعة');
      }
    } catch {
      toast.error('فشل في تحديث حالة الدفعة');
    }
  };

  const isOverdue = (payment: Payment) => {
    return payment.status === 'pending' && isPast(parseISO(payment.dueDate));
  };

  // Summary stats
  const totalPending = payments.filter((p) => p.status === 'pending').length;
  const totalOverdue = payments.filter((p) => p.status === 'overdue' || isOverdue(p)).length;
  const totalPaid = payments.filter((p) => p.status === 'paid').length;

  const PaymentCardSkeleton = () => (
    <Card>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-6 w-16" />
        </div>
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-8 w-full" />
      </CardContent>
    </Card>
  );

  const activeContracts = contracts.filter((c) => c.status === 'active');

  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">المدفوعات</h1>
          <p className="text-muted-foreground mt-1">إدارة وتتبع المدفوعات</p>
        </div>
        <Button onClick={() => { resetForm(); setShowAddDialog(true); }} className="gap-2 self-start">
          <Plus className="size-4" />
          إضافة دفعة
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <Clock className="size-5 text-amber-500 mx-auto mb-2" />
            <div className="text-2xl font-bold">{totalPending}</div>
            <div className="text-xs text-muted-foreground">معلقة</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <AlertTriangle className="size-5 text-rose-500 mx-auto mb-2" />
            <div className="text-2xl font-bold text-rose-600">{totalOverdue}</div>
            <div className="text-xs text-muted-foreground">متأخرة</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <CheckCircle className="size-5 text-emerald-500 mx-auto mb-2" />
            <div className="text-2xl font-bold text-emerald-600">{totalPaid}</div>
            <div className="text-xs text-muted-foreground">مدفوعة</div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <div className="space-y-3">
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="بحث برقم العقد أو اسم العميل..."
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
                    {(Object.entries(PAYMENT_STATUS_LABELS) as [PaymentStatus, string][]).map(([key, label]) => (
                      <SelectItem key={key} value={key}>{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={filterContract} onValueChange={setFilterContract}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="العقد" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">كل العقود</SelectItem>
                    {contracts.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        عقد #{c.contractNumber} — {c.customer?.name}
                      </SelectItem>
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
        عرض {sortedPayments.length} من {payments.length} دفعة
      </div>

      {/* Payments List */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <PaymentCardSkeleton key={i} />
          ))}
        </div>
      ) : sortedPayments.length === 0 ? (
        <div className="text-center py-16">
          <CreditCard className="size-16 text-muted-foreground/50 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-muted-foreground">لا توجد مدفوعات</h3>
          <p className="text-sm text-muted-foreground mt-1">
            {searchQuery || filterStatus !== 'all' || filterContract !== 'all'
              ? 'جرّب تعديل عوامل التصفية'
              : 'ابدأ بإضافة أول دفعة'}
          </p>
          {!searchQuery && filterStatus === 'all' && filterContract === 'all' && (
            <Button onClick={() => { resetForm(); setShowAddDialog(true); }} className="mt-4 gap-2">
              <Plus className="size-4" />
              إضافة دفعة
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {sortedPayments.map((payment, i) => {
            const overdue = payment.status === 'overdue' || isOverdue(payment);
            const effectiveStatus = payment.status === 'pending' && overdue ? 'overdue' : payment.status;

            return (
              <motion.div
                key={payment.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
              >
                <Card className={`hover:shadow-md transition-shadow ${
                  overdue && payment.status !== 'paid' ? 'border-rose-200 bg-rose-50/30' : ''
                }`}>
                  <CardContent className="p-4 space-y-3">
                    {/* Header */}
                    <div className="flex items-center justify-between">
                      <span className="text-lg font-bold">
                        {formatPrice(payment.amount, payment.currency)}
                      </span>
                      <Badge className={PAYMENT_STATUS_COLORS[effectiveStatus]}>
                        {PAYMENT_STATUS_LABELS[effectiveStatus]}
                      </Badge>
                    </div>

                    {/* Contract info */}
                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                      <FileText className="size-3" />
                      <span>عقد #{payment.contract?.contractNumber || '—'}</span>
                    </div>

                    {/* Customer */}
                    {payment.contract?.customer && (
                      <div className="text-xs text-muted-foreground">
                        العميل: {payment.contract.customer.name}
                      </div>
                    )}

                    {/* Due Date */}
                    <div className={`flex items-center gap-1 text-sm ${overdue && payment.status !== 'paid' ? 'text-rose-600' : 'text-muted-foreground'}`}>
                      <Calendar className="size-3" />
                      <span>
                        {format(new Date(payment.dueDate), 'yyyy/MM/dd', { locale: ar })}
                        {overdue && payment.status !== 'paid' && (
                          <span className="mr-2 text-xs font-medium">(متأخر)</span>
                        )}
                      </span>
                    </div>

                    {/* Paid date */}
                    {payment.paidDate && (
                      <div className="flex items-center gap-1 text-sm text-emerald-600">
                        <CheckCircle className="size-3" />
                        <span>تاريخ الدفع: {format(new Date(payment.paidDate), 'yyyy/MM/dd', { locale: ar })}</span>
                      </div>
                    )}

                    {/* Mark as paid button */}
                    {payment.status !== 'paid' && (
                      <Button
                        variant={overdue ? 'destructive' : 'default'}
                        size="sm"
                        className="w-full gap-1 text-xs"
                        onClick={() => handleMarkAsPaid(payment)}
                      >
                        <CheckCircle className="size-3" />
                        تسجيل كمدفوع
                      </Button>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Add Payment Dialog */}
      <Dialog open={showAddDialog} onOpenChange={(open) => { setShowAddDialog(open); if (!open) resetForm(); }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>إضافة دفعة جديدة</DialogTitle>
            <DialogDescription>أدخل بيانات الدفعة</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label>العقد *</Label>
              <Select value={formData.contractId} onValueChange={(v) => setFormData({ ...formData, contractId: v })}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="اختر العقد" />
                </SelectTrigger>
                <SelectContent>
                  {activeContracts.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      عقد #{c.contractNumber} — {c.customer?.name} ({c.property?.title || c.car?.title})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>المبلغ *</Label>
                <Input
                  type="number"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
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
            </div>

            <div className="space-y-2">
              <Label>تاريخ الاستحقاق *</Label>
              <Input
                type="date"
                value={formData.dueDate}
                onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                dir="ltr"
              />
            </div>

            <div className="space-y-2">
              <Label>ملاحظات</Label>
              <Textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="ملاحظات إضافية..."
                rows={2}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddDialog(false)}>إلغاء</Button>
            <Button onClick={handleSubmit} disabled={saving}>
              {saving ? 'جاري الحفظ...' : 'إضافة'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
