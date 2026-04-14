'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calculator,
  Search,
  Plus,
  Filter,
  TrendingUp,
  TrendingDown,
  ArrowUpDown,
  Trash2,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
  TRANSACTION_TYPE_LABELS,
  TRANSACTION_TYPE_COLORS,
  CURRENCY_SYMBOLS,
  CURRENCY_LABELS,
  INCOME_CATEGORIES,
  EXPENSE_CATEGORIES,
} from '@/lib/constants';
import type { Transaction, TransactionType, Currency } from '@/lib/types';
import { toast } from 'sonner';
import { format, startOfMonth, endOfMonth, parseISO, isWithinInterval } from 'date-fns';
import { ar } from 'date-fns/locale';

export default function AccountingPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterCurrency, setFilterCurrency] = useState<string>('all');
  const [showFilters, setShowFilters] = useState(false);
  const [saving, setSaving] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(format(new Date(), 'yyyy-MM'));

  // Dialog states
  const [showAddDialog, setShowAddDialog] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    type: 'income' as TransactionType,
    amount: '',
    currency: 'SYP' as Currency,
    category: '',
    description: '',
    date: format(new Date(), 'yyyy-MM-dd'),
  });

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/transactions');
      if (res.ok) {
        const data = await res.json();
        setTransactions(Array.isArray(data) ? data : data.data || []);
      }
    } catch {
      toast.error('فشل في تحميل بيانات المحاسبة');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Filtered transactions
  const filteredTransactions = transactions.filter((t) => {
    const matchSearch =
      !searchQuery ||
      t.description?.includes(searchQuery) ||
      t.category?.includes(searchQuery);
    const matchType = filterType === 'all' || t.type === filterType;
    const matchCategory = filterCategory === 'all' || t.category === filterCategory;
    const matchCurrency = filterCurrency === 'all' || t.currency === filterCurrency;

    // Month filter
    const monthStart = startOfMonth(new Date(currentMonth));
    const monthEnd = endOfMonth(new Date(currentMonth));
    const matchMonth = isWithinInterval(parseISO(t.date), { start: monthStart, end: monthEnd });

    return matchSearch && matchType && matchCategory && matchCurrency && matchMonth;
  });

  // Sorted by date desc
  const sortedTransactions = [...filteredTransactions].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  const formatPrice = (amount: number, currency: Currency) => {
    return `${amount.toLocaleString('ar-SY')} ${CURRENCY_SYMBOLS[currency] || currency}`;
  };

  // Summary calculations for current month
  const monthTransactions = transactions.filter((t) => {
    const monthStart = startOfMonth(new Date(currentMonth));
    const monthEnd = endOfMonth(new Date(currentMonth));
    return isWithinInterval(parseISO(t.date), { start: monthStart, end: monthEnd });
  });

  const monthIncomeSYP = monthTransactions
    .filter((t) => t.type === 'income' && t.currency === 'SYP')
    .reduce((sum, t) => sum + t.amount, 0);
  const monthIncomeUSD = monthTransactions
    .filter((t) => t.type === 'income' && t.currency === 'USD')
    .reduce((sum, t) => sum + t.amount, 0);
  const monthExpenseSYP = monthTransactions
    .filter((t) => t.type === 'expense' && t.currency === 'SYP')
    .reduce((sum, t) => sum + t.amount, 0);
  const monthExpenseUSD = monthTransactions
    .filter((t) => t.type === 'expense' && t.currency === 'USD')
    .reduce((sum, t) => sum + t.amount, 0);

  // All-time totals
  const totalIncomeSYP = transactions
    .filter((t) => t.type === 'income' && t.currency === 'SYP')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalIncomeUSD = transactions
    .filter((t) => t.type === 'income' && t.currency === 'USD')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalExpenseSYP = transactions
    .filter((t) => t.type === 'expense' && t.currency === 'SYP')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalExpenseUSD = transactions
    .filter((t) => t.type === 'expense' && t.currency === 'USD')
    .reduce((sum, t) => sum + t.amount, 0);

  const resetForm = () => {
    setFormData({
      type: 'income',
      amount: '',
      currency: 'SYP',
      category: '',
      description: '',
      date: format(new Date(), 'yyyy-MM-dd'),
    });
  };

  const handleSubmit = async () => {
    if (!formData.amount || !formData.date) {
      toast.error('يرجى إدخال المبلغ والتاريخ');
      return;
    }

    try {
      setSaving(true);
      const res = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: formData.type,
          amount: Number(formData.amount),
          currency: formData.currency,
          category: formData.category || undefined,
          description: formData.description || undefined,
          date: formData.date,
        }),
      });

      if (res.ok) {
        toast.success('تم إضافة المعاملة بنجاح');
        setShowAddDialog(false);
        resetForm();
        fetchData();
      } else {
        const err = await res.json();
        toast.error(err.error || 'حدث خطأ أثناء الحفظ');
      }
    } catch {
      toast.error('فشل في حفظ المعاملة');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذه المعاملة؟')) return;
    try {
      const res = await fetch(`/api/transactions/${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('تم حذف المعاملة بنجاح');
        fetchData();
      } else {
        toast.error('فشل في حذف المعاملة');
      }
    } catch {
      toast.error('فشل في حذف المعاملة');
    }
  };

  const categories = formData.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const TransactionRowSkeleton = () => (
    <div className="flex items-center justify-between p-3 rounded-lg border">
      <div className="flex items-center gap-3 flex-1">
        <Skeleton className="size-8 rounded-full" />
        <div className="space-y-1 flex-1">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-24" />
        </div>
      </div>
      <Skeleton className="h-5 w-20" />
    </div>
  );

  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">المحاسبة</h1>
          <p className="text-muted-foreground mt-1">إدارة إيرادات ومصروفات المكتب</p>
        </div>
        <Button onClick={() => { resetForm(); setShowAddDialog(true); }} className="gap-2 self-start">
          <Plus className="size-4" />
          إضافة معاملة
        </Button>
      </div>

      {/* Financial Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs text-muted-foreground flex items-center gap-1">
              <TrendingUp className="size-3 text-emerald-500" />
              إيرادات الشهر (ل.س)
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="text-lg font-bold text-emerald-600">
              {monthIncomeSYP.toLocaleString('ar-SY')} <span className="text-xs font-normal">ل.س</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs text-muted-foreground flex items-center gap-1">
              <TrendingDown className="size-3 text-rose-500" />
              مصروفات الشهر (ل.س)
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="text-lg font-bold text-rose-600">
              {monthExpenseSYP.toLocaleString('ar-SY')} <span className="text-xs font-normal">ل.س</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs text-muted-foreground">إيرادات الشهر ($)</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="text-lg font-bold text-emerald-600">
              {monthIncomeUSD.toLocaleString('ar-SY')} <span className="text-xs font-normal">$</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs text-muted-foreground">مصروفات الشهر ($)</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="text-lg font-bold text-rose-600">
              {monthExpenseUSD.toLocaleString('ar-SY')} <span className="text-xs font-normal">$</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Net Balance Card */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="text-sm text-muted-foreground mb-1">صافي ربح الشهر</div>
              <div className="flex items-center gap-4">
                <div>
                  <span className="text-xs text-muted-foreground">ل.س: </span>
                  <span className={`text-lg font-bold ${(monthIncomeSYP - monthExpenseSYP) >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {(monthIncomeSYP - monthExpenseSYP).toLocaleString('ar-SY')}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground">$: </span>
                  <span className={`text-lg font-bold ${(monthIncomeUSD - monthExpenseUSD) >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {(monthIncomeUSD - monthExpenseUSD).toLocaleString('ar-SY')}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Label className="text-sm">الشهر:</Label>
              <Input
                type="month"
                value={currentMonth}
                onChange={(e) => setCurrentMonth(e.target.value)}
                className="w-[160px]"
                dir="ltr"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* All-time summary */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">ملخص إجمالي</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
            <div>
              <div className="text-muted-foreground text-xs">إجمالي الإيرادات (ل.س)</div>
              <div className="font-bold text-emerald-600">{totalIncomeSYP.toLocaleString('ar-SY')} ل.س</div>
            </div>
            <div>
              <div className="text-muted-foreground text-xs">إجمالي الإيرادات ($)</div>
              <div className="font-bold text-emerald-600">{totalIncomeUSD.toLocaleString('ar-SY')} $</div>
            </div>
            <div>
              <div className="text-muted-foreground text-xs">إجمالي المصروفات (ل.س)</div>
              <div className="font-bold text-rose-600">{totalExpenseSYP.toLocaleString('ar-SY')} ل.س</div>
            </div>
            <div>
              <div className="text-muted-foreground text-xs">إجمالي المصروفات ($)</div>
              <div className="font-bold text-rose-600">{totalExpenseUSD.toLocaleString('ar-SY')} $</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Search and Filters */}
      <div className="space-y-3">
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="بحث بالوصف أو الفئة..."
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
                <Select value={filterType} onValueChange={(v) => { setFilterType(v); setFilterCategory('all'); }}>
                  <SelectTrigger className="w-[120px]">
                    <SelectValue placeholder="النوع" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">الكل</SelectItem>
                    {(Object.entries(TRANSACTION_TYPE_LABELS) as [TransactionType, string][]).map(([key, label]) => (
                      <SelectItem key={key} value={key}>{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {filterType !== 'all' && (
                  <Select value={filterCategory} onValueChange={setFilterCategory}>
                    <SelectTrigger className="w-[160px]">
                      <SelectValue placeholder="الفئة" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">كل الفئات</SelectItem>
                      {(filterType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((cat) => (
                        <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                <Select value={filterCurrency} onValueChange={setFilterCurrency}>
                  <SelectTrigger className="w-[120px]">
                    <SelectValue placeholder="العملة" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">الكل</SelectItem>
                    {(Object.entries(CURRENCY_LABELS) as [Currency, string][]).map(([key, label]) => (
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
        عرض {sortedTransactions.length} معاملة في {format(new Date(currentMonth), 'MMMM yyyy', { locale: ar })}
      </div>

      {/* Transaction List */}
      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <TransactionRowSkeleton key={i} />
          ))}
        </div>
      ) : sortedTransactions.length === 0 ? (
        <div className="text-center py-16">
          <Calculator className="size-16 text-muted-foreground/50 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-muted-foreground">لا توجد معاملات</h3>
          <p className="text-sm text-muted-foreground mt-1">
            {searchQuery || filterType !== 'all'
              ? 'جرّب تعديل عوامل التصفية'
              : 'ابدأ بإضافة أول معاملة'}
          </p>
          {!searchQuery && filterType === 'all' && (
            <Button onClick={() => { resetForm(); setShowAddDialog(true); }} className="mt-4 gap-2">
              <Plus className="size-4" />
              إضافة معاملة
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-2 max-h-[600px] overflow-y-auto">
          {sortedTransactions.map((transaction, i) => (
            <motion.div
              key={transaction.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.02 }}
            >
              <div className="flex items-center justify-between p-3 rounded-lg border hover:bg-accent/30 transition-colors group">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                    transaction.type === 'income' ? 'bg-emerald-100' : 'bg-rose-100'
                  }`}>
                    {transaction.type === 'income' ? (
                      <TrendingUp className="size-4 text-emerald-600" />
                    ) : (
                      <TrendingDown className="size-4 text-rose-600" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium truncate">
                        {transaction.description || transaction.category || '—'}
                      </span>
                      <Badge className={TRANSACTION_TYPE_COLORS[transaction.type]}>
                        {TRANSACTION_TYPE_LABELS[transaction.type]}
                      </Badge>
                    </div>
                    <div className="text-xs text-muted-foreground flex items-center gap-2">
                      {transaction.category && (
                        <span>{transaction.category}</span>
                      )}
                      <span>{format(new Date(transaction.date), 'yyyy/MM/dd', { locale: ar })}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-sm font-bold ${
                    transaction.type === 'income' ? 'text-emerald-600' : 'text-rose-600'
                  }`}>
                    {transaction.type === 'income' ? '+' : '-'}
                    {formatPrice(transaction.amount, transaction.currency)}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive h-7 w-7"
                    onClick={() => handleDelete(transaction.id)}
                  >
                    <Trash2 className="size-3" />
                  </Button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Add Transaction Dialog */}
      <Dialog open={showAddDialog} onOpenChange={(open) => { setShowAddDialog(open); if (!open) resetForm(); }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>إضافة معاملة جديدة</DialogTitle>
            <DialogDescription>أدخل بيانات المعاملة</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>النوع *</Label>
                <Select value={formData.type} onValueChange={(v: TransactionType) => {
                  setFormData({ ...formData, type: v, category: '' });
                }}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.entries(TRANSACTION_TYPE_LABELS) as [TransactionType, string][]).map(([key, label]) => (
                      <SelectItem key={key} value={key}>{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>التاريخ *</Label>
                <Input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  dir="ltr"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2 col-span-1">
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
              <div className="space-y-2">
                <Label>الفئة</Label>
                <Select value={formData.category} onValueChange={(v) => setFormData({ ...formData, category: v })}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="اختر" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>الوصف</Label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="وصف المعاملة..."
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
