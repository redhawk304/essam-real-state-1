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
  UserCheck,
  Building2,
  Car,
  Ban,
  XCircle,
  CreditCard,
  ArrowRight,
  Handshake,
  Loader2,
  Briefcase,
  UserCog,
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
  CONTRACT_TYPE_COLORS,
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
  Broker,
  Agent,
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
import { useAppStore } from '@/store/app-store';

export default function ContractsPage() {
  const [view, setView] = useState<'list' | 'form' | 'detail'>('list');
  const [contracts, setContracts] = useState<RentalContract[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [cars, setCars] = useState<CarType[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [owners, setOwners] = useState<Owner[]>([]);
  const [brokers, setBrokers] = useState<Broker[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');
  const [showFilters, setShowFilters] = useState(false);

  const [selectedContract, setSelectedContract] = useState<RentalContract | null>(null);
  const [saving, setSaving] = useState(false);

  // Inline customer creation
  const [showNewCustomer, setShowNewCustomer] = useState(false);
  const [newCustomer, setNewCustomer] = useState({ name: '', phone: '' });
  const [creatingCustomer, setCreatingCustomer] = useState(false);

  // Inline broker creation
  const [showNewBroker, setShowNewBroker] = useState(false);
  const [newBroker, setNewBroker] = useState({ name: '', phone: '', defaultCommissionRate: '' });
  const [creatingBroker, setCreatingBroker] = useState(false);

  // Inline agent creation
  const [showNewAgent, setShowNewAgent] = useState(false);
  const [newAgent, setNewAgent] = useState({ name: '', phone: '', defaultCommissionRate: '' });
  const [creatingAgent, setCreatingAgent] = useState(false);

  // Agents list
  const [agents, setAgents] = useState<Agent[]>([]);

  // Form state
  const [formData, setFormData] = useState({
    contractType: 'sell' as ContractType,
    propertyId: '',
    carId: '',
    customerId: '',
    ownerId: '',
    contractDate: '',
    contractTime: '',
    startDate: '',
    endDate: '',
    monthlyAmount: '',
    currency: 'SYP' as Currency,
    depositAmount: '',
    depositCurrency: 'SYP' as Currency,
    totalPrice: '',
    totalPriceCurrency: 'SYP' as Currency,
    brokerId: '',
    commissionRate: '',
    commissionAmount: '',
    commissionCurrency: 'SYP' as Currency,
    agentId: '',
    agentCommissionRate: '',
    agentCommissionAmount: '',
    agentCommissionCurrency: 'SYP' as Currency,
    notes: '',
  });

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [contractsRes, propsRes, carsRes, custRes, ownRes, brokRes, agntRes] = await Promise.all([
        fetch('/api/contracts'),
        fetch('/api/properties'),
        fetch('/api/cars'),
        fetch('/api/customers'),
        fetch('/api/owners'),
        fetch('/api/brokers'),
        fetch('/api/agents'),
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
      if (brokRes.ok) {
        const data = await brokRes.json();
        setBrokers(Array.isArray(data) ? data : data.data || []);
      }
      if (agntRes.ok) {
        const data = await agntRes.json();
        setAgents(Array.isArray(data) ? data : data.data || []);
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
      c.car?.title.includes(searchQuery) ||
      c.broker?.name.includes(searchQuery) ||
      c.agent?.name.includes(searchQuery);
    const matchStatus = filterStatus === 'all' || c.status === filterStatus;
    const matchType = filterType === 'all' || c.contractType === filterType;
    return matchSearch && matchStatus && matchType;
  });

  const formatPrice = (amount: number, currency: string) => {
    return `${amount.toLocaleString()} ${CURRENCY_SYMBOLS[currency] || currency}`;
  };

  const resetForm = () => {
    setFormData({
      contractType: 'sell',
      propertyId: '',
      carId: '',
      customerId: '',
      ownerId: '',
      contractDate: '',
      contractTime: '',
      startDate: '',
      endDate: '',
      monthlyAmount: '',
      currency: 'SYP',
      depositAmount: '',
      depositCurrency: 'SYP',
      totalPrice: '',
      totalPriceCurrency: 'SYP',
      brokerId: '',
      commissionRate: '',
      commissionAmount: '',
      commissionCurrency: 'SYP',
      agentId: '',
      agentCommissionRate: '',
      agentCommissionAmount: '',
      agentCommissionCurrency: 'SYP',
      notes: '',
    });
    setShowNewCustomer(false);
    setNewCustomer({ name: '', phone: '' });
    setShowNewBroker(false);
    setNewBroker({ name: '', phone: '', defaultCommissionRate: '' });
    setShowNewAgent(false);
    setNewAgent({ name: '', phone: '', defaultCommissionRate: '' });
  };

  // Available items filtered by contract type
  const availableProperties = properties.filter((p) => {
    if (formData.contractType === 'rent') return p.status === 'available_for_rent';
    return p.status === 'available_for_sale';
  });
  const availableCars = cars.filter((c) => {
    if (formData.contractType === 'rent') return c.status === 'available_for_rent';
    return c.status === 'available_for_sale';
  });

  // Inline customer creation
  const handleCreateCustomer = async () => {
    if (!newCustomer.name.trim() || !newCustomer.phone.trim()) {
      toast.error('يرجى إدخال اسم العميل ورقم الهاتف');
      return;
    }
    try {
      setCreatingCustomer(true);
      const res = await fetch('/api/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newCustomer.name.trim(),
          phone: newCustomer.phone.trim(),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const created = data.data || data;
        setCustomers((prev) => [created, ...prev]);
        setFormData((prev) => ({ ...prev, customerId: created.id }));
        setShowNewCustomer(false);
        setNewCustomer({ name: '', phone: '' });
        toast.success('تم إضافة العميل بنجاح');
      } else {
        const err = await res.json();
        toast.error(err.error || 'فشل في إضافة العميل');
      }
    } catch {
      toast.error('فشل في إضافة العميل');
    } finally {
      setCreatingCustomer(false);
    }
  };

  // Inline broker creation
  const handleCreateBroker = async () => {
    if (!newBroker.name.trim() || !newBroker.phone.trim()) {
      toast.error('يرجى إدخال اسم الوسيط ورقم الهاتف');
      return;
    }
    try {
      setCreatingBroker(true);
      const res = await fetch('/api/brokers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newBroker.name.trim(),
          phone: newBroker.phone.trim(),
          defaultCommissionRate: newBroker.defaultCommissionRate ? Number(newBroker.defaultCommissionRate) : undefined,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const created = data.data || data;
        setBrokers((prev) => [created, ...prev]);
        setFormData((prev) => ({ ...prev, brokerId: created.id }));
        if (created.defaultCommissionRate && !formData.commissionRate) {
          setFormData((prev) => ({ ...prev, commissionRate: created.defaultCommissionRate.toString() }));
        }
        setShowNewBroker(false);
        setNewBroker({ name: '', phone: '', defaultCommissionRate: '' });
        toast.success('تم إضافة الوسيط بنجاح');
      } else {
        const err = await res.json();
        toast.error(err.error || 'فشل في إضافة الوسيط');
      }
    } catch {
      toast.error('فشل في إضافة الوسيط');
    } finally {
      setCreatingBroker(false);
    }
  };

  // Inline agent creation
  const handleCreateAgent = async () => {
    if (!newAgent.name.trim() || !newAgent.phone.trim()) {
      toast.error('يرجى إدخال اسم المندوب ورقم الهاتف');
      return;
    }
    try {
      setCreatingAgent(true);
      const res = await fetch('/api/agents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newAgent.name.trim(),
          phone: newAgent.phone.trim(),
          defaultCommissionRate: newAgent.defaultCommissionRate ? Number(newAgent.defaultCommissionRate) : undefined,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const created = data.data || data;
        setAgents((prev) => [created, ...prev]);
        setFormData((prev) => ({ ...prev, agentId: created.id }));
        if (created.defaultCommissionRate && !formData.agentCommissionRate) {
          setFormData((prev) => ({ ...prev, agentCommissionRate: created.defaultCommissionRate.toString() }));
        }
        setShowNewAgent(false);
        setNewAgent({ name: '', phone: '', defaultCommissionRate: '' });
        toast.success('تم إضافة المندوب بنجاح');
      } else {
        const err = await res.json();
        toast.error(err.error || 'فشل في إضافة المندوب');
      }
    } catch {
      toast.error('فشل في إضافة المندوب');
    } finally {
      setCreatingAgent(false);
    }
  };

  // Calculate month diff for auto commission
  const monthDiff = (() => {
    if (formData.startDate && formData.endDate) {
      const start = new Date(formData.startDate);
      const end = new Date(formData.endDate);
      const diff = (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
      return diff > 0 ? diff : 1;
    }
    return 1;
  })();

  const openDetailView = async (contract: RentalContract) => {
    setSelectedContract(contract);
    try {
      const res = await fetch(`/api/contracts/${contract.id}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedContract(data.data || data);
      }
    } catch {
      // Use local data
    }
    setView('detail');
  };

  // Handle cross-page navigation to open a specific contract detail
  const { navigationTarget, clearNavigationTarget, pendingAction, setPendingAction } = useAppStore();
  useEffect(() => {
    if (navigationTarget && navigationTarget.page === 'contracts' && navigationTarget.detailId) {
      const contractId = navigationTarget.detailId;
      // Try to find in already-loaded contracts first
      const found = contracts.find((c) => c.id === contractId);
      if (found) {
        openDetailView(found);
      } else {
        // Fetch the contract directly
        (async () => {
          try {
            const res = await fetch(`/api/contracts/${contractId}`);
            if (res.ok) {
              const data = await res.json();
              const contract = data.data || data;
              setSelectedContract(contract);
              setView('detail');
            }
          } catch {
            // fallback
          }
        })();
      }
      clearNavigationTarget();
    }
  }, [navigationTarget, contracts, clearNavigationTarget]);

  // Handle pending action (e.g. "add" from dashboard quick actions)
  useEffect(() => {
    if (pendingAction && pendingAction.page === 'contracts' && pendingAction.action === 'add') {
      resetForm();
      setView('form');
      setPendingAction(null);
    }
  }, [pendingAction, setPendingAction]);

  const handleSubmit = async () => {
    const isRent = formData.contractType === 'rent';
    const isSellBuy = formData.contractType === 'sell' || formData.contractType === 'buy';

    if (!formData.customerId || !formData.ownerId) {
      toast.error('يرجى اختيار العميل والمالك');
      return;
    }
    if (!formData.propertyId && !formData.carId) {
      toast.error('يرجى اختيار العقار أو السيارة');
      return;
    }

    if (isRent) {
      if (!formData.startDate || !formData.endDate || !formData.monthlyAmount) {
        toast.error('يرجى ملء جميع الحقول المطلوبة للإيجار');
        return;
      }
    }
    if (isSellBuy) {
      if (!formData.contractDate || !formData.totalPrice) {
        toast.error('يرجى ملء تاريخ العقد والسعر الإجمالي');
        return;
      }
    }

    try {
      setSaving(true);
      const body: Record<string, unknown> = {
        contractType: formData.contractType,
        customerId: formData.customerId,
        ownerId: formData.ownerId,
        notes: formData.notes || undefined,
      };

      if (formData.propertyId) body.propertyId = formData.propertyId;
      if (formData.carId) body.carId = formData.carId;
      if (formData.brokerId) body.brokerId = formData.brokerId;
      if (formData.commissionRate) body.commissionRate = Number(formData.commissionRate);
      if (formData.commissionAmount) body.commissionAmount = Number(formData.commissionAmount);
      if (formData.commissionCurrency) body.commissionCurrency = formData.commissionCurrency;
      if (formData.agentId) body.agentId = formData.agentId;
      if (formData.agentCommissionRate) body.agentCommissionRate = Number(formData.agentCommissionRate);
      if (formData.agentCommissionAmount) body.agentCommissionAmount = Number(formData.agentCommissionAmount);
      if (formData.agentCommissionCurrency) body.agentCommissionCurrency = formData.agentCommissionCurrency;

      if (isRent) {
        body.startDate = formData.startDate;
        body.endDate = formData.endDate;
        body.monthlyAmount = Number(formData.monthlyAmount);
        body.currency = formData.currency;
        body.depositAmount = formData.depositAmount ? Number(formData.depositAmount) : 0;
        body.depositCurrency = formData.depositCurrency;
      } else {
        const dateTimeStr = formData.contractTime
          ? `${formData.contractDate}T${formData.contractTime}:00`
          : `${formData.contractDate}T00:00:00`;
        body.contractDate = dateTimeStr;
        body.totalPrice = Number(formData.totalPrice);
        body.totalPriceCurrency = formData.totalPriceCurrency;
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
        body: JSON.stringify({ status: 'expired' }),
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
        body: JSON.stringify({ status: 'cancelled' }),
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

  const isRent = formData.contractType === 'rent';

  const getItemIcon = (contract: RentalContract) => {
    if (contract.property) return <Building2 className="size-4 text-primary" />;
    if (contract.car) return <Car className="size-4 text-primary" />;
    return <FileText className="size-4 text-primary" />;
  };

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
                <p className="text-muted-foreground mt-1">إدارة العقود (بيع، شراء، إيجار)</p>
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
                    placeholder="بحث برقم العقد، العميل، المالك، الوسيط..."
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
                {filteredContracts.map((contract, i) => {
                  const isRentContract = contract.contractType === 'rent';
                  return (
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
                              <Handshake className="size-4 text-muted-foreground" />
                              <span className="font-semibold text-sm">عقد #{contract.contractNumber}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Badge className={CONTRACT_TYPE_COLORS[contract.contractType]}>
                                {CONTRACT_TYPE_LABELS[contract.contractType]}
                              </Badge>
                            </div>
                          </div>

                          {/* Item */}
                          <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                            {getItemIcon(contract)}
                            <span>{contract.property?.title || contract.car?.title || '—'}</span>
                          </div>

                          {/* Customer, Owner, Broker */}
                          <div className="space-y-1 text-xs">
                            <div className="flex items-center gap-1 text-muted-foreground">
                              <User className="size-3" />
                              <span>العميل: {contract.customer?.name || '—'}</span>
                            </div>
                            <div className="flex items-center gap-1 text-muted-foreground">
                              <User className="size-3" />
                              <span>المالك: {contract.owner?.name || '—'}</span>
                            </div>
                            {contract.broker && (
                              <div className="flex items-center gap-1 text-muted-foreground">
                                <Briefcase className="size-3" />
                                <span>الوسيط: {contract.broker.name}</span>
                              </div>
                            )}
                            {contract.agent && (
                              <div className="flex items-center gap-1 text-muted-foreground">
                                <UserCog className="size-3" />
                                <span>المندوب: {contract.agent.name}</span>
                              </div>
                            )}
                          </div>

                          {/* Dates */}
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Calendar className="size-3" />
                            <span>
                              {isRentContract
                                ? `${contract.startDate ? format(new Date(contract.startDate), 'yyyy/MM/dd', { locale: ar }) : '—'} — ${contract.endDate ? format(new Date(contract.endDate), 'yyyy/MM/dd', { locale: ar }) : '—'}`
                                : contract.contractDate
                                  ? format(new Date(contract.contractDate), 'yyyy/MM/dd HH:mm', { locale: ar })
                                  : '—'}
                            </span>
                          </div>

                          {/* Commission */}
                          {contract.commissionAmount != null && contract.commissionAmount > 0 && (
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-muted-foreground flex items-center gap-1">
                                <Briefcase className="size-3 text-amber-600" />
                                العمولة ({contract.commissionRate}%)
                              </span>
                              <span className="font-medium text-amber-700">
                                {formatPrice(contract.commissionAmount, contract.commissionCurrency || 'SYP')}
                              </span>
                            </div>
                          )}
                          {contract.agentCommissionAmount != null && contract.agentCommissionAmount > 0 && (
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-muted-foreground flex items-center gap-1">
                                <UserCog className="size-3 text-teal-600" />
                                عمولة المندوب ({contract.agentCommissionRate}%)
                              </span>
                              <span className="font-medium text-teal-700">
                                {formatPrice(contract.agentCommissionAmount, contract.agentCommissionCurrency || 'SYP')}
                              </span>
                            </div>
                          )}

                          {/* Amount */}
                          <div className="flex items-center justify-between pt-2 border-t">
                            <div className="flex items-center gap-1">
                              <CreditCard className="size-3 text-muted-foreground" />
                              <span className="text-xs text-muted-foreground">
                                {isRentContract ? 'القيمة الشهرية' : 'السعر الإجمالي'}
                              </span>
                            </div>
                            <span className="font-bold text-sm">
                              {isRentContract
                                ? (contract.monthlyAmount != null ? formatPrice(contract.monthlyAmount, contract.currency) : '—')
                                : (contract.totalPrice != null ? formatPrice(contract.totalPrice, contract.totalPriceCurrency || 'SYP') : '—')}
                            </span>
                          </div>

                          {/* Status + View */}
                          <div className="flex items-center justify-between gap-2">
                            <Badge className={CONTRACT_STATUS_COLORS[contract.status]}>
                              {CONTRACT_STATUS_LABELS[contract.status]}
                            </Badge>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="gap-1 text-xs"
                              onClick={() => openDetailView(contract)}
                            >
                              <Eye className="size-3" />
                              عرض
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  );
                })}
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
            {/* Header */}
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" onClick={() => { setView('list'); resetForm(); }}>
                <ArrowRight className="size-5" />
              </Button>
              <div>
                <h1 className="text-2xl font-bold">إنشاء عقد جديد</h1>
                <p className="text-sm text-muted-foreground">أدخل بيانات العقد الجديد</p>
              </div>
            </div>

            {/* Contract Form */}
            <Card>
              <CardContent className="p-6">
                <div className="grid gap-4">
                  {/* Contract Type */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>نوع العملية *</Label>
                      <Select value={formData.contractType} onValueChange={(v: ContractType) => {
                        setFormData((prev) => ({
                          ...prev,
                          contractType: v,
                          propertyId: '',
                          carId: '',
                          ownerId: '',
                        }));
                      }}>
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

                    {/* Property */}
                    <div className="space-y-2">
                      <Label>العقار</Label>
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
                          <SelectValue placeholder="اختر العقار (اختياري)" />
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
                  </div>

                  {/* Car + Owner */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>السيارة</Label>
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
                          <SelectValue placeholder="اختر السيارة (اختياري)" />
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
                  </div>

                  {/* Broker with inline creation */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Label className="flex-shrink-0">الوسيط</Label>
                      <span className="text-xs text-muted-foreground">(اختياري)</span>
                    </div>
                    {!showNewBroker ? (
                      <div className="flex gap-2">
                        <Select value={formData.brokerId} onValueChange={(v) => {
                          setFormData({ ...formData, brokerId: v });
                          const brk = brokers.find((b) => b.id === v);
                          if (brk && !formData.commissionRate) {
                            setFormData((prev) => ({ ...prev, commissionRate: brk.defaultCommissionRate?.toString() || '' }));
                          }
                        }}>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="اختر الوسيط" />
                          </SelectTrigger>
                          <SelectContent>
                            {brokers.filter((b) => b.status === 'active').map((b) => (
                              <SelectItem key={b.id} value={b.id}>{b.name} — {b.phone}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="shrink-0 gap-1 whitespace-nowrap"
                          onClick={() => setShowNewBroker(true)}
                        >
                          <Plus className="size-3" />
                          وسيط جديد
                        </Button>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-2 p-3 rounded-lg border bg-accent/30">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium">إضافة وسيط جديد</span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="size-6 p-0"
                            onClick={() => { setShowNewBroker(false); setNewBroker({ name: '', phone: '', defaultCommissionRate: '' }); }}
                          >
                            <XCircle className="size-3" />
                          </Button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <Input
                            placeholder="اسم الوسيط"
                            value={newBroker.name}
                            onChange={(e) => setNewBroker({ ...newBroker, name: e.target.value })}
                          />
                          <Input
                            placeholder="رقم الهاتف"
                            value={newBroker.phone}
                            onChange={(e) => setNewBroker({ ...newBroker, phone: e.target.value })}
                            dir="ltr"
                          />
                          <Input
                            placeholder="نسبة العمولة %"
                            type="number"
                            value={newBroker.defaultCommissionRate}
                            onChange={(e) => setNewBroker({ ...newBroker, defaultCommissionRate: e.target.value })}
                            dir="ltr"
                          />
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          className="w-fit gap-1"
                          disabled={creatingBroker}
                          onClick={handleCreateBroker}
                        >
                          {creatingBroker ? <Loader2 className="size-3 animate-spin" /> : <Plus className="size-3" />}
                          إضافة وحفظ
                        </Button>
                      </div>
                    )}
                  </div>

                  {/* Agent with inline creation */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Label className="flex-shrink-0">المندوب</Label>
                      <span className="text-xs text-muted-foreground">(اختياري)</span>
                    </div>
                    {!showNewAgent ? (
                      <div className="flex gap-2">
                        <Select value={formData.agentId} onValueChange={(v) => {
                          setFormData({ ...formData, agentId: v });
                          const agnt = agents.find((a) => a.id === v);
                          if (agnt) {
                            setFormData((prev) => ({
                              ...prev,
                              agentCommissionRate: prev.agentCommissionRate || agnt.defaultCommissionRate?.toString() || '',
                              agentCommissionCurrency: agnt.defaultCommissionCurrency || prev.agentCommissionCurrency,
                            }));
                          }
                        }}>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="اختر المندوب" />
                          </SelectTrigger>
                          <SelectContent>
                            {agents.filter((a) => a.status === 'active').map((a) => (
                              <SelectItem key={a.id} value={a.id}>{a.name} — {a.phone}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="shrink-0 gap-1 whitespace-nowrap"
                          onClick={() => setShowNewAgent(true)}
                        >
                          <Plus className="size-3" />
                          مندوب جديد
                        </Button>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-2 p-3 rounded-lg border bg-accent/30">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium">إضافة مندوب جديد</span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="size-6 p-0"
                            onClick={() => { setShowNewAgent(false); setNewAgent({ name: '', phone: '', defaultCommissionRate: '' }); }}
                          >
                            <XCircle className="size-3" />
                          </Button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <Input
                            placeholder="اسم المندوب"
                            value={newAgent.name}
                            onChange={(e) => setNewAgent({ ...newAgent, name: e.target.value })}
                          />
                          <Input
                            placeholder="رقم الهاتف"
                            value={newAgent.phone}
                            onChange={(e) => setNewAgent({ ...newAgent, phone: e.target.value })}
                            dir="ltr"
                          />
                          <Input
                            placeholder="نسبة العمولة %"
                            type="number"
                            value={newAgent.defaultCommissionRate}
                            onChange={(e) => setNewAgent({ ...newAgent, defaultCommissionRate: e.target.value })}
                            dir="ltr"
                          />
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          className="w-fit gap-1"
                          disabled={creatingAgent}
                          onClick={handleCreateAgent}
                        >
                          {creatingAgent ? <Loader2 className="size-3 animate-spin" /> : <Plus className="size-3" />}
                          إضافة وحفظ
                        </Button>
                      </div>
                    )}
                  </div>

                  {/* Customer with inline creation */}
                  <div className="space-y-2">
                    <Label>العميل *</Label>
                    {!showNewCustomer ? (
                      <div className="flex gap-2">
                        <Select value={formData.customerId} onValueChange={(v) => setFormData({ ...formData, customerId: v })}>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="اختر العميل" />
                          </SelectTrigger>
                          <SelectContent>
                            {customers.map((c) => (
                              <SelectItem key={c.id} value={c.id}>{c.name} — {c.phone}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="shrink-0 gap-1 whitespace-nowrap"
                          onClick={() => setShowNewCustomer(true)}
                        >
                          <Plus className="size-3" />
                          عميل جديد
                        </Button>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-2 p-3 rounded-lg border bg-accent/30">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium">إضافة عميل جديد</span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="size-6 p-0"
                            onClick={() => { setShowNewCustomer(false); setNewCustomer({ name: '', phone: '' }); }}
                          >
                            <XCircle className="size-3" />
                          </Button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <Input
                            placeholder="اسم العميل"
                            value={newCustomer.name}
                            onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })}
                          />
                          <Input
                            placeholder="رقم الهاتف"
                            value={newCustomer.phone}
                            onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })}
                            dir="ltr"
                          />
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          className="w-fit gap-1"
                          disabled={creatingCustomer}
                          onClick={handleCreateCustomer}
                        >
                          {creatingCustomer ? <Loader2 className="size-3 animate-spin" /> : <Plus className="size-3" />}
                          إضافة وحفظ
                        </Button>
                      </div>
                    )}
                  </div>

                  {/* Conditional fields */}
                  {isRent ? (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>تاريخ البداية *</Label>
                          <Input type="date" value={formData.startDate} onChange={(e) => setFormData({ ...formData, startDate: e.target.value })} dir="ltr" />
                        </div>
                        <div className="space-y-2">
                          <Label>تاريخ النهاية *</Label>
                          <Input type="date" value={formData.endDate} onChange={(e) => setFormData({ ...formData, endDate: e.target.value })} dir="ltr" />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                        <div className="space-y-2 col-span-1">
                          <Label>القيمة الشهرية *</Label>
                          <Input type="number" value={formData.monthlyAmount} onChange={(e) => setFormData({ ...formData, monthlyAmount: e.target.value })} placeholder="0" />
                        </div>
                        <div className="space-y-2">
                          <Label>العملة</Label>
                          <Select value={formData.currency} onValueChange={(v: Currency) => setFormData({ ...formData, currency: v })}>
                            <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {(Object.entries(CURRENCY_LABELS) as [Currency, string][]).map(([key, label]) => (
                                <SelectItem key={key} value={key}>{label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label>عقدة التأمين</Label>
                          <Input type="number" value={formData.depositAmount} onChange={(e) => setFormData({ ...formData, depositAmount: e.target.value })} placeholder="0" />
                        </div>
                        <div className="space-y-2">
                          <Label>عملة التأمين</Label>
                          <Select value={formData.depositCurrency} onValueChange={(v: Currency) => setFormData({ ...formData, depositCurrency: v })}>
                            <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {(Object.entries(CURRENCY_LABELS) as [Currency, string][]).map(([key, label]) => (
                                <SelectItem key={key} value={key}>{label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="space-y-2">
                          <Label>تاريخ العقد *</Label>
                          <Input type="date" value={formData.contractDate} onChange={(e) => setFormData({ ...formData, contractDate: e.target.value })} dir="ltr" />
                        </div>
                        <div className="space-y-2">
                          <Label>وقت العقد</Label>
                          <Input type="time" value={formData.contractTime} onChange={(e) => setFormData({ ...formData, contractTime: e.target.value })} dir="ltr" />
                        </div>
                        <div className="space-y-2">
                          <Label>العملة</Label>
                          <Select value={formData.totalPriceCurrency} onValueChange={(v: Currency) => setFormData({ ...formData, totalPriceCurrency: v })}>
                            <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {(Object.entries(CURRENCY_LABELS) as [Currency, string][]).map(([key, label]) => (
                                <SelectItem key={key} value={key}>{label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label>السعر الإجمالي *</Label>
                        <Input type="number" value={formData.totalPrice} onChange={(e) => setFormData({ ...formData, totalPrice: e.target.value })} placeholder="0" />
                      </div>
                    </>
                  )}

                  {/* Commission */}
                  <Card className="border-dashed">
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center gap-2 text-base">
                        <Briefcase className="size-4" />
                        العمولة
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="space-y-2">
                          <Label>نسبة العمولة %</Label>
                          <Input
                            type="number"
                            step="0.1"
                            min="0"
                            max="100"
                            value={formData.commissionRate}
                            onChange={(e) => {
                              const rate = e.target.value;
                              let amount = formData.commissionAmount;
                              if (rate) {
                                const total = isRent
                                  ? (Number(formData.monthlyAmount) * monthDiff)
                                  : Number(formData.totalPrice);
                                amount = (total * Number(rate) / 100).toFixed(0);
                              }
                              setFormData({ ...formData, commissionRate: rate, commissionAmount: amount });
                            }}
                            placeholder="مثال: 2.5"
                            dir="ltr"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>مبلغ العمولة</Label>
                          <Input
                            type="number"
                            value={formData.commissionAmount}
                            onChange={(e) => setFormData({ ...formData, commissionAmount: e.target.value })}
                            placeholder="0"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>عملة العمولة</Label>
                          <Select value={formData.commissionCurrency} onValueChange={(v: Currency) => setFormData({ ...formData, commissionCurrency: v })}>
                            <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {(Object.entries(CURRENCY_LABELS) as [Currency, string][]).map(([key, label]) => (
                                <SelectItem key={key} value={key}>{label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Agent Commission */}
                  {(formData.agentId || formData.agentCommissionRate || formData.agentCommissionAmount) && (
                    <Card className="border-dashed border-teal-300">
                      <CardHeader className="pb-3">
                        <CardTitle className="flex items-center gap-2 text-base">
                          <UserCog className="size-4 text-teal-600" />
                          عمولة المندوب
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <div className="space-y-2">
                            <Label>نسبة العمولة %</Label>
                            <Input
                              type="number"
                              step="0.1"
                              min="0"
                              max="100"
                              value={formData.agentCommissionRate}
                              onChange={(e) => {
                                const rate = e.target.value;
                                let amount = formData.agentCommissionAmount;
                                if (rate) {
                                  const total = isRent
                                    ? (Number(formData.monthlyAmount) * monthDiff)
                                    : Number(formData.totalPrice);
                                  amount = (total * Number(rate) / 100).toFixed(0);
                                }
                                setFormData({ ...formData, agentCommissionRate: rate, agentCommissionAmount: amount });
                              }}
                              placeholder="مثال: 2.5"
                              dir="ltr"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>مبلغ العمولة</Label>
                            <Input
                              type="number"
                              value={formData.agentCommissionAmount}
                              onChange={(e) => setFormData({ ...formData, agentCommissionAmount: e.target.value })}
                              placeholder="0"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>عملة العمولة</Label>
                            <Select value={formData.agentCommissionCurrency} onValueChange={(v: Currency) => setFormData({ ...formData, agentCommissionCurrency: v })}>
                              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                              <SelectContent>
                                {(Object.entries(CURRENCY_LABELS) as [Currency, string][]).map(([key, label]) => (
                                  <SelectItem key={key} value={key}>{label}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Notes */}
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
                  entityType={formData.propertyId ? 'property' : 'car'}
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
            {/* Header */}
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" onClick={() => setView('list')}>
                <ArrowRight className="size-5" />
              </Button>
              <div className="flex items-center gap-3 flex-1">
                <div>
                  <h1 className="text-2xl font-bold flex items-center gap-2">
                    <Handshake className="size-5" />
                    عقد #{selectedContract.contractNumber}
                  </h1>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge className={CONTRACT_TYPE_COLORS[selectedContract.contractType]}>
                      {CONTRACT_TYPE_LABELS[selectedContract.contractType]}
                    </Badge>
                    <Badge className={CONTRACT_STATUS_COLORS[selectedContract.status]}>
                      {CONTRACT_STATUS_LABELS[selectedContract.status]}
                    </Badge>
                    {selectedContract.property && <Badge variant="outline"><Building2 className="size-3 inline ml-1" />{selectedContract.property.propertyType}</Badge>}
                    {selectedContract.car && <Badge variant="outline"><Car className="size-3 inline ml-1" />{selectedContract.car.make} {selectedContract.car.model}</Badge>}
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
                    {selectedContract.broker && (
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">الوسيط</span>
                        <span className="text-sm flex items-center gap-1">
                          <Briefcase className="size-3.5 text-primary" />
                          {selectedContract.broker.name}
                        </span>
                      </div>
                    )}
                    {selectedContract.agent && (
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">المندوب</span>
                        <span className="text-sm flex items-center gap-1">
                          <UserCog className="size-3.5 text-teal-600" />
                          {selectedContract.agent.name}
                        </span>
                      </div>
                    )}
                    {selectedContract.contractDate ? (
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">تاريخ العقد</span>
                        <span className="text-sm">
                          {format(new Date(selectedContract.contractDate), 'yyyy/MM/dd HH:mm', { locale: ar })}
                        </span>
                      </div>
                    ) : selectedContract.startDate ? (
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">تاريخ البداية</span>
                        <span className="text-sm">
                          {format(new Date(selectedContract.startDate), 'yyyy/MM/dd', { locale: ar })}
                        </span>
                      </div>
                    ) : null}
                    {selectedContract.endDate && (
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">تاريخ النهاية</span>
                        <span className="text-sm">
                          {format(new Date(selectedContract.endDate), 'yyyy/MM/dd', { locale: ar })}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="space-y-4">
                    {selectedContract.monthlyAmount != null && selectedContract.monthlyAmount > 0 && (
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">القيمة الشهرية</span>
                        <span className="text-sm font-bold">
                          {formatPrice(selectedContract.monthlyAmount, selectedContract.currency)}
                        </span>
                      </div>
                    )}
                    {selectedContract.totalPrice != null && selectedContract.totalPrice > 0 && (
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">السعر الإجمالي</span>
                        <span className="text-sm font-bold">
                          {formatPrice(selectedContract.totalPrice, selectedContract.totalPriceCurrency || 'SYP')}
                        </span>
                      </div>
                    )}
                    {selectedContract.depositAmount > 0 && (
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">عقدة التأمين</span>
                        <span className="text-sm">
                          {formatPrice(selectedContract.depositAmount, selectedContract.depositCurrency)}
                        </span>
                      </div>
                    )}
                    {selectedContract.commissionRate != null && selectedContract.commissionAmount != null && selectedContract.commissionAmount > 0 && (
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">العمولة ({selectedContract.commissionRate}%)</span>
                        <span className="text-sm font-bold text-amber-600">
                          {formatPrice(selectedContract.commissionAmount, selectedContract.commissionCurrency || 'SYP')}
                        </span>
                      </div>
                    )}
                    {selectedContract.agentCommissionRate != null && selectedContract.agentCommissionAmount != null && selectedContract.agentCommissionAmount > 0 && (
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">عمولة المندوب ({selectedContract.agentCommissionRate}%)</span>
                        <span className="text-sm font-bold text-teal-600">
                          {formatPrice(selectedContract.agentCommissionAmount, selectedContract.agentCommissionCurrency || 'SYP')}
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

            {/* Payment Schedule - only for rent */}
            {selectedContract.contractType === 'rent' && (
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
            )}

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
