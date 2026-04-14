'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  UserCheck,
  Search,
  Plus,
  Edit2,
  Trash2,
  Eye,
  Phone,
  Mail,
  MapPin,
  Building2,
  Car,
  FileText,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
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
import type { Owner } from '@/lib/types';
import { toast } from 'sonner';

export default function OwnersPage() {
  const [owners, setOwners] = useState<Owner[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Dialog states
  const [showFormDialog, setShowFormDialog] = useState(false);
  const [showDetailDialog, setShowDetailDialog] = useState(false);
  const [editingOwner, setEditingOwner] = useState<Owner | null>(null);
  const [selectedOwner, setSelectedOwner] = useState<Owner | null>(null);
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
      const res = await fetch('/api/owners');
      if (res.ok) {
        const data = await res.json();
        setOwners(Array.isArray(data) ? data : data.data || []);
      }
    } catch {
      toast.error('فشل في تحميل بيانات الملاك');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredOwners = owners.filter((o) => {
    if (!searchQuery) return true;
    return (
      o.name.includes(searchQuery) ||
      o.phone.includes(searchQuery) ||
      o.phone2?.includes(searchQuery) ||
      o.email?.includes(searchQuery) ||
      o.address?.includes(searchQuery)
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
    setEditingOwner(null);
  };

  const openAddDialog = () => {
    resetForm();
    setShowFormDialog(true);
  };

  const openEditDialog = (owner: Owner) => {
    setEditingOwner(owner);
    setFormData({
      name: owner.name,
      phone: owner.phone,
      phone2: owner.phone2 || '',
      email: owner.email || '',
      address: owner.address || '',
      idNumber: owner.idNumber || '',
      notes: owner.notes || '',
    });
    setShowFormDialog(true);
  };

  const openDetailDialog = async (owner: Owner) => {
    setSelectedOwner(owner);
    // Fetch owner with relations
    try {
      const res = await fetch(`/api/owners/${owner.id}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedOwner(data);
      }
    } catch {
      // Use the local data
    }
    setShowDetailDialog(true);
  };

  const handleSubmit = async () => {
    if (!formData.name || !formData.phone) {
      toast.error('يرجى إدخال الاسم ورقم الهاتف على الأقل');
      return;
    }

    try {
      setSaving(true);
      const url = editingOwner ? `/api/owners/${editingOwner.id}` : '/api/owners';
      const method = editingOwner ? 'PUT' : 'POST';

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
        toast.success(editingOwner ? 'تم تحديث بيانات المالك بنجاح' : 'تم إضافة المالك بنجاح');
        setShowFormDialog(false);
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
    if (!confirm('هل أنت متأكد من حذف هذا المالك؟ سيؤثر ذلك على العقارات والسيارات المرتبطة.')) return;
    try {
      const res = await fetch(`/api/owners/${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('تم حذف المالك بنجاح');
        fetchData();
      } else {
        toast.error('فشل في حذف المالك');
      }
    } catch {
      toast.error('فشل في حذف المالك');
    }
  };

  const OwnerCardSkeleton = () => (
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

  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">الملاك</h1>
          <p className="text-muted-foreground mt-1">إدارة بيانات الملاك</p>
        </div>
        <Button onClick={openAddDialog} className="gap-2 self-start">
          <Plus className="size-4" />
          إضافة مالك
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
        عرض {filteredOwners.length} من {owners.length} مالك
      </div>

      {/* Owners Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <OwnerCardSkeleton key={i} />
          ))}
        </div>
      ) : filteredOwners.length === 0 ? (
        <div className="text-center py-16">
          <UserCheck className="size-16 text-muted-foreground/50 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-muted-foreground">لا يوجد ملاك</h3>
          <p className="text-sm text-muted-foreground mt-1">
            {searchQuery ? 'جرّب تعديل البحث' : 'ابدأ بإضافة أول مالك'}
          </p>
          {!searchQuery && (
            <Button onClick={openAddDialog} className="mt-4 gap-2">
              <Plus className="size-4" />
              إضافة مالك
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredOwners.map((owner, i) => (
            <motion.div
              key={owner.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
            >
              <Card className="hover:shadow-md transition-shadow">
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-lg shrink-0">
                      {owner.name.charAt(0)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold text-sm truncate">{owner.name}</h3>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Phone className="size-3 shrink-0" />
                        <span className="truncate">{owner.phone}</span>
                      </div>
                    </div>
                  </div>

                  {owner.email && (
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Mail className="size-3 shrink-0" />
                      <span className="truncate">{owner.email}</span>
                    </div>
                  )}

                  {owner.address && (
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <MapPin className="size-3 shrink-0" />
                      <span className="truncate">{owner.address}</span>
                    </div>
                  )}

                  {/* Stats */}
                  <div className="flex items-center gap-3 text-xs text-muted-foreground pt-2 border-t">
                    <span className="flex items-center gap-1">
                      <Building2 className="size-3" />
                      {owner.properties?.length || 0} عقارات
                    </span>
                    <span className="flex items-center gap-1">
                      <Car className="size-3" />
                      {owner.cars?.length || 0} سيارات
                    </span>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 pt-2 border-t">
                    <Button variant="ghost" size="sm" className="gap-1 text-xs flex-1" onClick={() => openDetailDialog(owner)}>
                      <Eye className="size-3" />
                      عرض
                    </Button>
                    <Button variant="ghost" size="sm" className="gap-1 text-xs flex-1" onClick={() => openEditDialog(owner)}>
                      <Edit2 className="size-3" />
                      تعديل
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="gap-1 text-xs text-destructive hover:text-destructive"
                      onClick={() => handleDelete(owner.id)}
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

      {/* Add/Edit Dialog */}
      <Dialog open={showFormDialog} onOpenChange={(open) => { setShowFormDialog(open); if (!open) resetForm(); }}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingOwner ? 'تعديل بيانات المالك' : 'إضافة مالك جديد'}</DialogTitle>
            <DialogDescription>
              {editingOwner ? 'قم بتعديل بيانات المالك' : 'أدخل بيانات المالك الجديد'}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label>الاسم *</Label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="اسم المالك"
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

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowFormDialog(false)}>إلغاء</Button>
            <Button onClick={handleSubmit} disabled={saving}>
              {saving ? 'جاري الحفظ...' : editingOwner ? 'تحديث' : 'إضافة'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Detail Dialog */}
      <Dialog open={showDetailDialog} onOpenChange={setShowDetailDialog}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          {selectedOwner && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-lg">
                    {selectedOwner.name.charAt(0)}
                  </div>
                  {selectedOwner.name}
                </DialogTitle>
                <DialogDescription>بيانات المالك التفصيلية</DialogDescription>
              </DialogHeader>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Phone className="size-4 text-muted-foreground" />
                    <span className="text-sm">{selectedOwner.phone}</span>
                  </div>
                  {selectedOwner.phone2 && (
                    <div className="flex items-center gap-2">
                      <Phone className="size-4 text-muted-foreground" />
                      <span className="text-sm">{selectedOwner.phone2}</span>
                    </div>
                  )}
                  {selectedOwner.email && (
                    <div className="flex items-center gap-2">
                      <Mail className="size-4 text-muted-foreground" />
                      <span className="text-sm" dir="ltr">{selectedOwner.email}</span>
                    </div>
                  )}
                  {selectedOwner.address && (
                    <div className="flex items-center gap-2">
                      <MapPin className="size-4 text-muted-foreground" />
                      <span className="text-sm">{selectedOwner.address}</span>
                    </div>
                  )}
                  {selectedOwner.idNumber && (
                    <div className="flex items-center gap-2">
                      <FileText className="size-4 text-muted-foreground" />
                      <span className="text-sm">رقم الهوية: {selectedOwner.idNumber}</span>
                    </div>
                  )}
                </div>
              </div>

              {selectedOwner.notes && (
                <div className="pt-2 border-t">
                  <Label className="text-muted-foreground">ملاحظات</Label>
                  <p className="text-sm mt-1 whitespace-pre-wrap">{selectedOwner.notes}</p>
                </div>
              )}

              {/* Owner's Properties */}
              {selectedOwner.properties && selectedOwner.properties.length > 0 && (
                <div className="pt-4 border-t">
                  <h4 className="font-medium flex items-center gap-2 mb-3">
                    <Building2 className="size-4" />
                    العقارات ({selectedOwner.properties.length})
                  </h4>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {selectedOwner.properties.map((property) => (
                      <div key={property.id} className="flex items-center justify-between p-2 rounded-lg border text-sm">
                        <span className="font-medium truncate">{property.title}</span>
                        <span className="text-xs text-muted-foreground">{property.city}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Owner's Cars */}
              {selectedOwner.cars && selectedOwner.cars.length > 0 && (
                <div className="pt-4 border-t">
                  <h4 className="font-medium flex items-center gap-2 mb-3">
                    <Car className="size-4" />
                    السيارات ({selectedOwner.cars.length})
                  </h4>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {selectedOwner.cars.map((car) => (
                      <div key={car.id} className="flex items-center justify-between p-2 rounded-lg border text-sm">
                        <span className="font-medium truncate">{car.title}</span>
                        <span className="text-xs text-muted-foreground">{car.make} {car.model}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
