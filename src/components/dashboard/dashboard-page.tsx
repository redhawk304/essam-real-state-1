'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Building2,
  Car,
  UserCheck,
  Users,
  FileText,
  CreditCard,
  TrendingUp,
  TrendingDown,
  Plus,
  ArrowUpLeft,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useAppStore } from '@/store/app-store';
import type { DashboardStats, RentalContract, Payment } from '@/lib/types';
import type { PageId } from '@/store/app-store';
import {
  CURRENCY_SYMBOLS,
  CONTRACT_STATUS_LABELS,
  CONTRACT_STATUS_COLORS,
  PAYMENT_STATUS_LABELS,
  PAYMENT_STATUS_COLORS,
} from '@/lib/constants';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import { toast } from 'sonner';

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.05, duration: 0.3 },
  }),
};

export default function DashboardPage() {
  const { setActivePage, setPendingAction } = useAppStore();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentContracts, setRecentContracts] = useState<RentalContract[]>([]);
  const [recentPayments, setRecentPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [statsRes, contractsRes, paymentsRes] = await Promise.all([
        fetch('/api/stats'),
        fetch('/api/contracts?limit=5&sort=createdAt&order=desc'),
        fetch('/api/payments?limit=5&status=pending,overdue&sort=dueDate&order=asc'),
      ]);

      if (statsRes.ok) {
        const data = await statsRes.json();
        setStats(data.data || data);
      }
      if (contractsRes.ok) {
        const data = await contractsRes.json();
        setRecentContracts(Array.isArray(data) ? data : data.data || []);
      }
      if (paymentsRes.ok) {
        const data = await paymentsRes.json();
        setRecentPayments(Array.isArray(data) ? data : data.data || []);
      }
    } catch (error) {
      toast.error('فشل في تحميل بيانات لوحة التحكم');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number, currency: string) => {
    return `${amount.toLocaleString()} ${CURRENCY_SYMBOLS[currency] || currency}`;
  };

  const statCards: {
    title: string;
    value: number;
    icon: React.ElementType;
    color: string;
    bg: string;
    page: PageId;
  }[] = [
    {
      title: 'إجمالي العقارات',
      value: stats?.totalProperties ?? 0,
      icon: Building2,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
      page: 'properties',
    },
    {
      title: 'إجمالي السيارات',
      value: stats?.totalCars ?? 0,
      icon: Car,
      color: 'text-sky-600',
      bg: 'bg-sky-50',
      page: 'cars',
    },
    {
      title: 'الملاك',
      value: stats?.totalOwners ?? 0,
      icon: UserCheck,
      color: 'text-violet-600',
      bg: 'bg-violet-50',
      page: 'owners',
    },
    {
      title: 'العملاء',
      value: stats?.totalCustomers ?? 0,
      icon: Users,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
      page: 'customers',
    },
    {
      title: 'العقود النشطة',
      value: stats?.activeContracts ?? 0,
      icon: FileText,
      color: 'text-teal-600',
      bg: 'bg-teal-50',
      page: 'contracts',
    },
    {
      title: 'المدفوعات المعلقة',
      value: stats?.pendingPayments ?? 0,
      icon: CreditCard,
      color: 'text-rose-600',
      bg: 'bg-rose-50',
      page: 'payments',
    },
  ];

  if (loading) {
    return (
      <div className="space-y-6 p-4 md:p-6">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          <Skeleton className="h-48 rounded-xl" />
          <Skeleton className="h-48 rounded-xl" />
        </div>
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl md:text-3xl font-bold">لوحة التحكم</h1>
        <p className="text-muted-foreground mt-1">نظرة عامة على أداء مكتب عصام</p>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {statCards.map((card, i) => (
          <motion.div
            key={card.title}
            custom={i}
            variants={cardVariants}
            initial="hidden"
            animate="visible"
          >
            <Card
              className="hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => setActivePage(card.page)}
            >
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className={`p-2 rounded-lg ${card.bg}`}>
                    <card.icon className={`size-5 ${card.color}`} />
                  </div>
                </div>
                <div className="text-2xl font-bold">{card.value}</div>
                <div className="text-xs text-muted-foreground mt-1">{card.title}</div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Financial Summary */}
      <div className="grid md:grid-cols-2 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <TrendingUp className="size-5 text-emerald-600" />
                الإيرادات
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between p-3 rounded-lg bg-emerald-50">
                <span className="text-sm font-medium">إجمالي الإيرادات (ل.س)</span>
                <span className="font-bold text-emerald-700">
                  {formatCurrency(stats?.totalIncomeSYP ?? 0, 'SYP')}
                </span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-emerald-50">
                <span className="text-sm font-medium">إجمالي الإيرادات ($)</span>
                <span className="font-bold text-emerald-700">
                  {formatCurrency(stats?.totalIncomeUSD ?? 0, 'USD')}
                </span>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <TrendingDown className="size-5 text-rose-600" />
                المصروفات
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between p-3 rounded-lg bg-rose-50">
                <span className="text-sm font-medium">إجمالي المصروفات (ل.س)</span>
                <span className="font-bold text-rose-700">
                  {formatCurrency(stats?.totalExpenseSYP ?? 0, 'SYP')}
                </span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-rose-50">
                <span className="text-sm font-medium">إجمالي المصروفات ($)</span>
                <span className="font-bold text-rose-700">
                  {formatCurrency(stats?.totalExpenseUSD ?? 0, 'USD')}
                </span>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Quick Actions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.45 }}
      >
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">إجراءات سريعة</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-3">
              <Button
                onClick={() => {
                  setPendingAction({ page: 'properties', action: 'add' });
                  setActivePage('properties');
                }}
                className="gap-2"
              >
                <Plus className="size-4" />
                إضافة عقار
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  setPendingAction({ page: 'cars', action: 'add' });
                  setActivePage('cars');
                }}
                className="gap-2"
              >
                <Plus className="size-4" />
                إضافة سيارة
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setPendingAction({ page: 'contracts', action: 'add' });
                  setActivePage('contracts');
                }}
                className="gap-2"
              >
                <Plus className="size-4" />
                عقد جديد
              </Button>
              <Button
                variant="outline"
                onClick={() => setActivePage('payments')}
                className="gap-2"
              >
                <CreditCard className="size-4" />
                المدفوعات المعلقة
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Recent Activity */}
      <div className="grid md:grid-cols-2 gap-4">
        {/* Recent Contracts */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <ArrowUpLeft className="size-5" />
                  أحدث العقود
                </CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setActivePage('contracts')}
                >
                  عرض الكل
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {recentContracts.length === 0 ? (
                <div className="text-center text-muted-foreground text-sm py-6">
                  لا توجد عقود بعد
                </div>
              ) : (
                <div className="space-y-3 max-h-64 overflow-y-auto">
                  {recentContracts.map((contract) => (
                    <div
                      key={contract.id}
                      className="flex items-center justify-between p-3 rounded-lg border hover:bg-accent/50 transition-colors cursor-pointer"
                      onClick={() => setActivePage('contracts')}
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-sm truncate">
                          عقد #{contract.contractNumber}
                        </div>
                        <div className="text-xs text-muted-foreground truncate">
                          {contract.customer?.name} — {contract.property?.title || contract.car?.title}
                        </div>
                      </div>
                      <Badge className={CONTRACT_STATUS_COLORS[contract.status]}>
                        {CONTRACT_STATUS_LABELS[contract.status]}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Pending/Overdue Payments */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.55 }}
        >
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  {stats && stats.overduePayments > 0 && (
                    <AlertTriangle className="size-5 text-rose-500" />
                  )}
                  <Clock className="size-5" />
                  مدفوعات معلقة ومتأخرة
                </CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setActivePage('payments')}
                >
                  عرض الكل
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {recentPayments.length === 0 ? (
                <div className="text-center text-muted-foreground text-sm py-6">
                  لا توجد مدفوعات معلقة
                </div>
              ) : (
                <div className="space-y-3 max-h-64 overflow-y-auto">
                  {recentPayments.map((payment) => (
                    <div
                      key={payment.id}
                      className={`flex items-center justify-between p-3 rounded-lg border transition-colors cursor-pointer ${
                        payment.status === 'overdue'
                          ? 'border-rose-200 bg-rose-50/50'
                          : 'hover:bg-accent/50'
                      }`}
                      onClick={() => setActivePage('payments')}
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-sm">
                          {formatCurrency(payment.amount, payment.currency)}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {payment.contract?.contractNumber
                            ? `عقد #${payment.contract.contractNumber}`
                            : ''}
                          {' — '}
                          {format(new Date(payment.dueDate), 'yyyy/MM/dd', { locale: ar })}
                        </div>
                      </div>
                      <Badge className={PAYMENT_STATUS_COLORS[payment.status]}>
                        {PAYMENT_STATUS_LABELS[payment.status]}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Overdue Warning */}
      {stats && stats.overduePayments > 0 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.6 }}
        >
          <Card className="border-rose-200 bg-rose-50/50">
            <CardContent className="p-4 flex items-center gap-3">
              <AlertTriangle className="size-6 text-rose-500 shrink-0" />
              <div>
                <div className="font-semibold text-rose-800">
                  تنبيه: يوجد {stats.overduePayments} مدفوعات متأخرة
                </div>
                <div className="text-sm text-rose-600">
                  يرجى مراجعة المدفوعات المتأخرة واتخاذ الإجراءات اللازمة
                </div>
              </div>
              <Button
                variant="destructive"
                size="sm"
                className="mr-auto"
                onClick={() => setActivePage('payments')}
              >
                مراجعة
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  );
}
