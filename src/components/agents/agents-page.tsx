'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  UserCog,
  Search,
  Plus,
  Edit2,
  Trash2,
  Phone,
  Mail,
  MapPin,
  ArrowRight,
  ArrowLeft,
  Loader2,
  Building2,
  Car,
  FileText,
  Users,
  UserCheck,
  Calendar,
  CreditCard,
  Briefcase,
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
import type { Agent, RentalContract } from '@/lib/types';
import {
  CURRENCY_SYMBOLS,
  AGENT_STATUS_LABELS,
  AGENT_STATUS_COLORS,
  CONTRACT_TYPE_LABELS,
  CONTRACT_TYPE_COLORS,
  CONTRACT_STATUS_LABELS,
  CONTRACT_STATUS_COLORS,
} from '@/lib/constants';
import { useAppStore } from '@/store/app-store';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';

type ViewMode = 'list' | 'form' | 'detail';

export default function AgentsPage() {
  const [view, setView] = useState<ViewMode>('list');
  const { navigateToDetail } = useAppStore();

  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Form state
  const [editingAgent, setEditingAgent] = useState<Agent | null>(null);
  const [saving, setSaving] = useState(false);

  // Detail state
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [agentContracts, setAgentContracts] = useState<RentalContract[]>([]);

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    phone2: '',
    email: '',
    address: '',
    idNumber: '',
    defaultCommissionRate: 2.5,
    defaultCommissionAmount: '' as string,
    defaultCommissionCurrency: 'SYP' as string,
    status: 'active' as 'active' | 'inactive',
    notes: '',
  });

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/agents');
      if (res.ok) {
        const data = await res.json();
        setAgents(Array.isArray(data) ? data : data.data || []);
      }
    } catch {
      toast.error('فشل في تحميل بيانات المندوبين');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredAgents = agents.filter((a) => {
    if (!searchQuery) return true;
    return (
      a.name.includes(searchQuery) ||
      a.phone.includes(searchQuery) ||
      a.phone2?.includes(searchQuery) ||
      a.email?.includes(searchQuery) ||
      a.address?.includes(searchQuery)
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
      defaultCommissionAmount: '',
      defaultCommissionCurrency: 'SYP',
      status: 'active',
      notes: '',
    });
    setEditingAgent(null);
  };

  const openAddForm = () => {
    resetForm();
    setView('form');
  };

  const openEditForm = (agent: Agent) => {
    setEditingAgent(agent);
    setFormData({
      name: agent.name,
      phone: agent.phone,
      phone2: agent.phone2 || '',
      email: agent.email || '',
      address: agent.address || '',
      idNumber: agent.idNumber || '',
      defaultCommissionRate: agent.defaultCommissionRate,
      defaultCommissionAmount: agent.defaultCommissionAmount != null ? String(agent.defaultCommissionAmount) : '',
      defaultCommissionCurrency: agent.defaultCommissionCurrency || 'SYP',
      status: agent.status,
      notes: agent.notes || '',
    });
    setView('form');
  };

  const openDetailView = async (agent: Agent) => {
    setSelectedAgent(agent);
    setView('detail');
    try {
      setDetailLoading(true);
      const res = await fetch(`/api/agents/${agent.id}`);
      if (res.ok) {
        const data = await res.json();
        const agentData = data.data || data;
        setAgentContracts(agentData.contracts || []);
      }
    } catch {
      setAgentContracts([]);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleBack = () => {
    setView('list');
    resetForm();
    setSelectedAgent(null);
    setAgentContracts([]);
  };

  const handleContractClick = (contractId: string) => {
    navigateToDetail({ page: 'contracts', detailId: contractId });
  };

  const handleSubmit = async () => {
    if (!formData.name || !formData.phone) {
      toast.error('يرجى إدخال الاسم ورقم الهاتف على الأقل');
      return;
    }

    try {
      setSaving(true);
      const url = editingAgent ? `/api/agents/${editingAgent.id}` : '/api/agents';
      const method = editingAgent ? 'PUT' : 'POST';

      const payload: Record<string, unknown> = {
          ...formData,
          phone2: formData.phone2 || undefined,
          email: formData.email || undefined,
          address: formData.address || undefined,
          idNumber: formData.idNumber || undefined,
          notes: formData.notes || undefined,
          defaultCommissionAmount: formData.defaultCommissionAmount ? parseFloat(formData.defaultCommissionAmount) : null,
        };

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        toast.success(editingAgent ? 'تم تحديث بيانات المندوب بنجاح' : 'تم إضافة المندوب بنجاح');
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
    if (!confirm('هل أنت متأكد من حذف هذا المندوب؟ سيؤثر ذلك على العقود المرتبطة.')) return;
    try {
      const res = await fetch(`/api/agents/${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('تم حذف المندوب بنجاح');
        fetchData();
      } else {
        toast.error('فشل في حذف المندوب');
      }
    } catch {
      toast.error('فشل في حذف المندوب');
    }
  };

  const AgentCardSkeleton = () => (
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
            <h1 className="text-2xl md:text-3xl font-bold">المندوبين</h1>
            <p className="text-muted-foreground mt-1">إدارة بيانات المندوبين وعقودهم</p>
          </div>
          <Button onClick={openAddForm} className="gap-2 self-start">
            <Plus className="size-4" />
            إضافة مندوب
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
          عرض {filteredAgents.length} من {agents.length} مندوب
        </div>

        {/* Agents Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <AgentCardSkeleton key={i} />
            ))}
          </div>
        ) : filteredAgents.length === 0 ? (
          <div className="text-center py-16">
            <UserCog className="size-16 text-muted-foreground/50 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-muted-foreground">لا يوجد مندوبين</h3>
            <p className="text-sm text-muted-foreground mt-1">
              {searchQuery ? 'جرّب تعديل البحث' : 'ابدأ بإضافة أول مندوب'}
            </p>
            {!searchQuery && (
              <Button onClick={openAddForm} className="mt-4 gap-2">
                <Plus className="size-4" />
                إضافة مندوب
              </Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredAgents.map((agent, i) => (
              <motion.div
                key={agent.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
              >
                <Card className="hover:shadow-md transition-shadow">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-lg shrink-0">
                        {agent.name.charAt(0)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-semibold text-sm truncate">{agent.name}</h3>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Phone className="size-3 shrink-0" />
                          <span className="truncate">{agent.phone}</span>
                        </div>
                      </div>
                    </div>

                    {agent.email && (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Mail className="size-3 shrink-0" />
                        <span className="truncate">{agent.email}</span>
                      </div>
                    )}

                    {agent.address && (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <MapPin className="size-3 shrink-0" />
                        <span className="truncate">{agent.address}</span>
                      </div>
                    )}

                    {/* Stats */}
                    <div className="flex items-center gap-3 text-xs text-muted-foreground pt-2 border-t">
                      <span className="flex items-center gap-1">
                        <FileText className="size-3" />
                        {agent._count?.contracts || 0} عقود
                      </span>
                      <Badge variant="secondary" className="text-xs font-medium">
                        عمولة {agent.defaultCommissionRate}%
                      </Badge>
                      {agent.defaultCommissionAmount != null && agent.defaultCommissionAmount > 0 && (
                        <Badge variant="secondary" className="text-xs font-medium">
                          مبلغ {agent.defaultCommissionAmount.toLocaleString()} {CURRENCY_SYMBOLS[agent.defaultCommissionCurrency || 'SYP']}
                        </Badge>
                      )}
                    </div>

                    {/* Status */}
                    <div className="flex items-center gap-2">
                      <Badge className={AGENT_STATUS_COLORS[agent.status]}>
                        {AGENT_STATUS_LABELS[agent.status]}
                      </Badge>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1 pt-2 border-t">
                      <Button variant="ghost" size="sm" className="gap-1 text-xs flex-1" onClick={() => openDetailView(agent)}>
                        <Users className="size-3" />
                        عرض
                      </Button>
                      <Button variant="ghost" size="sm" className="gap-1 text-xs flex-1" onClick={() => openEditForm(agent)}>
                        <Edit2 className="size-3" />
                        تعديل
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="gap-1 text-xs text-destructive hover:text-destructive"
                        onClick={() => handleDelete(agent.id)}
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
              {editingAgent ? 'تعديل المندوب' : 'إضافة مندوب جديد'}
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              {editingAgent ? 'قم بتعديل بيانات المندوب' : 'أدخل بيانات المندوب الجديد'}
            </p>
          </div>
        </div>

        {/* Agent Info Card */}
        <Card>
          <CardContent className="p-6">
            <div className="grid gap-4">
              <div className="space-y-2">
                <Label>الاسم *</Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="اسم المندوب"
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

              {/* Commission Section */}
              <div className="p-4 rounded-lg border bg-muted/30 space-y-4">
                <h3 className="text-sm font-semibold text-muted-foreground">بيانات العمولة</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
                    <Label>مبلغ العمولة</Label>
                    <div className="flex gap-2">
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={formData.defaultCommissionAmount}
                        onChange={(e) => setFormData({ ...formData, defaultCommissionAmount: e.target.value })}
                        placeholder="0"
                        className="flex-1"
                        dir="ltr"
                      />
                      <Select
                        value={formData.defaultCommissionCurrency}
                        onValueChange={(value) => setFormData({ ...formData, defaultCommissionCurrency: value })}
                      >
                        <SelectTrigger className="w-24 shrink-0">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="SYP">ل.س</SelectItem>
                          <SelectItem value="USD">$</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>الحالة</Label>
                    <Select
                      value={formData.status}
                      onValueChange={(value) => setFormData({ ...formData, status: value as 'active' | 'inactive' })}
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
            {saving ? 'جاري الحفظ...' : editingAgent ? 'تحديث' : 'إضافة'}
          </Button>
        </div>
      </div>
    );
  }

  // ─── Detail View ─────────────────────────────────────────────
  if (view === 'detail' && selectedAgent) {
    return (
      <div className="space-y-6 p-4 md:p-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={handleBack}>
            <ArrowRight className="size-5" />
          </Button>
          <div className="flex items-center gap-3 flex-1">
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xl shrink-0">
              {selectedAgent.name.charAt(0)}
            </div>
            <div>
              <h1 className="text-2xl font-bold">{selectedAgent.name}</h1>
              <div className="flex items-center gap-2 mt-1">
                <Badge className={AGENT_STATUS_COLORS[selectedAgent.status]}>
                  {AGENT_STATUS_LABELS[selectedAgent.status]}
                </Badge>
                <span className="text-sm text-muted-foreground">
                  عمولة {selectedAgent.defaultCommissionRate}%
                </span>
                {selectedAgent.defaultCommissionAmount != null && selectedAgent.defaultCommissionAmount > 0 && (
                  <span className="text-sm text-muted-foreground">
                    · مبلغ {selectedAgent.defaultCommissionAmount.toLocaleString()} {CURRENCY_SYMBOLS[selectedAgent.defaultCommissionCurrency || 'SYP']}
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="flex gap-2 shrink-0">
            <Button variant="outline" size="sm" className="gap-2" onClick={() => openEditForm(selectedAgent)}>
              <Edit2 className="size-4" />
              تعديل
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="gap-2 text-destructive hover:text-destructive"
              onClick={() => {
                handleDelete(selectedAgent.id).then(() => {
                  handleBack();
                });
              }}
            >
              <Trash2 className="size-4" />
              حذف
            </Button>
          </div>
        </div>

        {/* Agent Info Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0 }}
        >
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <UserCog className="size-5" />
                معلومات المندوب
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="flex items-center gap-2 text-sm">
                  <Phone className="size-4 text-muted-foreground shrink-0" />
                  <span className="text-muted-foreground">الهاتف:</span>
                  <span className="font-medium" dir="ltr">{selectedAgent.phone}</span>
                </div>
                {selectedAgent.phone2 && (
                  <div className="flex items-center gap-2 text-sm">
                    <Phone className="size-4 text-muted-foreground shrink-0" />
                    <span className="text-muted-foreground">هاتف ثانوي:</span>
                    <span className="font-medium" dir="ltr">{selectedAgent.phone2}</span>
                  </div>
                )}
                {selectedAgent.email && (
                  <div className="flex items-center gap-2 text-sm">
                    <Mail className="size-4 text-muted-foreground shrink-0" />
                    <span className="text-muted-foreground">البريد:</span>
                    <span className="font-medium" dir="ltr">{selectedAgent.email}</span>
                  </div>
                )}
                {selectedAgent.address && (
                  <div className="flex items-center gap-2 text-sm">
                    <MapPin className="size-4 text-muted-foreground shrink-0" />
                    <span className="text-muted-foreground">العنوان:</span>
                    <span className="font-medium">{selectedAgent.address}</span>
                  </div>
                )}
                {selectedAgent.idNumber && (
                  <div className="flex items-center gap-2 text-sm">
                    <span className="text-muted-foreground">رقم الهوية:</span>
                    <span className="font-medium" dir="ltr">{selectedAgent.idNumber}</span>
                  </div>
                )}
              </div>
              {selectedAgent.notes && (
                <div className="mt-4 p-3 rounded-lg bg-muted/50 text-sm">
                  <span className="text-muted-foreground">ملاحظات: </span>
                  {selectedAgent.notes}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Contracts List */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="size-5" />
                العقود
                <Badge variant="secondary" className="mr-auto">
                  {detailLoading ? '...' : agentContracts.length}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {detailLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="flex items-center gap-4 p-3 rounded-lg border">
                      <Skeleton className="w-9 h-9 rounded-lg" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-1/3" />
                        <Skeleton className="h-4 w-2/3" />
                      </div>
                      <Skeleton className="h-6 w-16" />
                    </div>
                  ))}
                </div>
              ) : agentContracts.length > 0 ? (
                <div className="space-y-3">
                  {agentContracts.map((contract) => {
                    const isRent = contract.contractType === 'rent';
                    const contractDate = isRent
                      ? (contract.startDate
                        ? format(new Date(contract.startDate), 'yyyy/MM/dd', { locale: ar })
                        : '—')
                      : (contract.contractDate
                        ? format(new Date(contract.contractDate), 'yyyy/MM/dd', { locale: ar })
                        : '—');
                    const amount = isRent
                      ? (contract.monthlyAmount != null ? contract.monthlyAmount : null)
                      : (contract.totalPrice != null ? contract.totalPrice : null);
                    const amountCurrency = isRent
                      ? contract.currency
                      : (contract.totalPriceCurrency || contract.currency);

                    return (
                      <div
                        key={contract.id}
                        className="rounded-lg border hover:shadow-md transition-all cursor-pointer group"
                        onClick={() => handleContractClick(contract.id)}
                      >
                        {/* Contract header row */}
                        <div className="flex items-center gap-3 p-3">
                          {/* Entity icon */}
                          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                            {contract.property ? (
                              <Building2 className="size-5 text-primary" />
                            ) : contract.car ? (
                              <Car className="size-5 text-primary" />
                            ) : (
                              <FileText className="size-5 text-primary" />
                            )}
                          </div>

                          {/* Contract info */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-semibold text-sm">{contract.contractNumber}</span>
                              <Badge className={`${CONTRACT_TYPE_COLORS[contract.contractType]} shrink-0`}>
                                {CONTRACT_TYPE_LABELS[contract.contractType]}
                              </Badge>
                              <Badge className={`${CONTRACT_STATUS_COLORS[contract.status]} shrink-0`}>
                                {CONTRACT_STATUS_LABELS[contract.status]}
                              </Badge>
                            </div>
                            <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground flex-wrap">
                              {contract.customer && (
                                <span className="flex items-center gap-1">
                                  <Users className="size-3" />
                                  {contract.customer.name}
                                </span>
                              )}
                              {contract.owner && (
                                <span className="flex items-center gap-1">
                                  <UserCheck className="size-3" />
                                  {contract.owner.name}
                                </span>
                              )}
                              {(contract.property || contract.car) && (
                                <span className="truncate">
                                  {contract.property?.title || contract.car?.title}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Date */}
                          <div className="text-left shrink-0 hidden sm:block">
                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Calendar className="size-3" />
                              <span dir="ltr">{contractDate}</span>
                            </div>
                            {amount != null && (
                              <div className="text-sm font-bold mt-1" dir="ltr">
                                {amount.toLocaleString()} {CURRENCY_SYMBOLS[amountCurrency]}
                              </div>
                            )}
                          </div>

                          {/* Arrow */}
                          <ArrowLeft className="size-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
                        </div>

                        {/* Commission details bar */}
                        <div className="px-3 pb-3">
                          <div className="flex items-center gap-4 flex-wrap text-xs bg-muted/40 rounded-md px-3 py-2">
                            {/* Broker commission */}
                            {contract.commissionAmount != null && contract.commissionAmount > 0 && (
                              <div className="flex items-center gap-1.5">
                                <Briefcase className="size-3 text-amber-600" />
                                <span className="text-muted-foreground">عمولة الوسيط:</span>
                                <span className="font-semibold text-amber-700" dir="ltr">
                                  {contract.commissionRate}% = {contract.commissionAmount.toLocaleString()} {CURRENCY_SYMBOLS[contract.commissionCurrency || 'SYP']}
                                </span>
                              </div>
                            )}

                            {/* Agent commission */}
                            {contract.agentCommissionAmount != null && contract.agentCommissionAmount > 0 ? (
                              <div className="flex items-center gap-1.5">
                                <UserCog className="size-3 text-teal-600" />
                                <span className="text-muted-foreground">عمولتك:</span>
                                <span className="font-semibold text-teal-700" dir="ltr">
                                  {contract.agentCommissionRate}% = {contract.agentCommissionAmount.toLocaleString()} {CURRENCY_SYMBOLS[contract.agentCommissionCurrency || 'SYP']}
                                </span>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1.5 text-muted-foreground/60">
                                <UserCog className="size-3" />
                                <span>لم يتم تحديد عمولة المندوب</span>
                              </div>
                            )}

                            {/* Mobile amount (show on small screens) */}
                            {amount != null && (
                              <div className="flex items-center gap-1 sm:hidden mr-auto">
                                <CreditCard className="size-3 text-muted-foreground" />
                                <span className="font-semibold" dir="ltr">
                                  {amount.toLocaleString()} {CURRENCY_SYMBOLS[amountCurrency]}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {/* Total commissions summary */}
                  {(() => {
                    const totalAgentSYP = agentContracts
                      .filter((c) => c.agentCommissionAmount != null && c.agentCommissionAmount > 0 && (c.agentCommissionCurrency || 'SYP') === 'SYP')
                      .reduce((sum, c) => sum + (c.agentCommissionAmount || 0), 0);
                    const totalAgentUSD = agentContracts
                      .filter((c) => c.agentCommissionAmount != null && c.agentCommissionAmount > 0 && c.agentCommissionCurrency === 'USD')
                      .reduce((sum, c) => sum + (c.agentCommissionAmount || 0), 0);

                    return (totalAgentSYP > 0 || totalAgentUSD > 0) ? (
                      <div className="p-3 rounded-lg border bg-primary/5">
                        <div className="flex items-center gap-2 text-sm font-semibold mb-2">
                          <UserCog className="size-4 text-primary" />
                          إجمالي عمولات المندوب
                        </div>
                        <div className="flex items-center gap-4 text-sm">
                          {totalAgentSYP > 0 && (
                            <span className="font-bold text-teal-700" dir="ltr">
                              {totalAgentSYP.toLocaleString()} ل.س
                            </span>
                          )}
                          {totalAgentUSD > 0 && (
                            <span className="font-bold text-teal-700" dir="ltr">
                              {totalAgentUSD.toLocaleString()} $
                            </span>
                          )}
                          <span className="text-muted-foreground text-xs mr-auto">
                            من {agentContracts.filter((c) => c.agentCommissionAmount != null && c.agentCommissionAmount > 0).length} عقد
                          </span>
                        </div>
                      </div>
                    ) : null;
                  })()}
                </div>
              ) : (
                <div className="text-center py-8">
                  <FileText className="size-12 text-muted-foreground/50 mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">لا توجد عقود مسجلة لهذا المندوب</p>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  // Fallback — should never reach here
  return null;
}
