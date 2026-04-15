'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  UserCheck,
  Search,
  Plus,
  Edit2,
  Trash2,
  Phone,
  Mail,
  MapPin,
  Building2,
  Car,
  FileText,
  ArrowRight,
  Loader2,
  Download,
  Eye,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import type { Owner, Property, Car, Document } from '@/lib/types';
import { toast } from 'sonner';
import { DocumentUploader } from '@/components/shared/document-uploader';
import { useAppStore } from '@/store/app-store';

type ViewMode = 'list' | 'form' | 'detail';

export default function OwnersPage() {
  const { navigateToDetail } = useAppStore();
  const [view, setView] = useState<ViewMode>('list');

  const [owners, setOwners] = useState<Owner[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Form state
  const [editingOwner, setEditingOwner] = useState<Owner | null>(null);
  const [selectedOwner, setSelectedOwner] = useState<Owner | null>(null);
  const [saving, setSaving] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [ownerDocuments, setOwnerDocuments] = useState<Document[]>([]);
  const [documentsLoading, setDocumentsLoading] = useState(false);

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

  const fetchOwnerDocuments = useCallback(async (ownerId: string) => {
    try {
      setDocumentsLoading(true);
      const res = await fetch(`/api/documents?entityType=owner&entityId=${ownerId}`);
      if (res.ok) {
        const data = await res.json();
        setOwnerDocuments(data.data || []);
      }
    } catch {
      setOwnerDocuments([]);
    } finally {
      setDocumentsLoading(false);
    }
  }, []);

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

  const openAddForm = () => {
    resetForm();
    setView('form');
  };

  const openEditForm = (owner: Owner) => {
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
    setView('form');
  };

  const openDetailView = async (owner: Owner) => {
    setSelectedOwner(owner);
    setView('detail');
    try {
      setDetailLoading(true);
      const res = await fetch(`/api/owners/${owner.id}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedOwner(data.data || data);
      }
    } catch {
      // Use the local data
    } finally {
      setDetailLoading(false);
    }
    fetchOwnerDocuments(owner.id);
  };

  const handleBack = () => {
    setView('list');
    resetForm();
    setSelectedOwner(null);
    setOwnerDocuments([]);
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

  // ─── List View ───────────────────────────────────────────────
  if (view === 'list') {
    return (
      <div className="space-y-6 p-4 md:p-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">الملاك</h1>
            <p className="text-muted-foreground mt-1">إدارة بيانات الملاك</p>
          </div>
          <Button onClick={openAddForm} className="gap-2 self-start">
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
              <Button onClick={openAddForm} className="mt-4 gap-2">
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
                      <Button variant="ghost" size="sm" className="gap-1 text-xs flex-1" onClick={() => openDetailView(owner)}>
                        <FileText className="size-3" />
                        عرض
                      </Button>
                      <Button variant="ghost" size="sm" className="gap-1 text-xs flex-1" onClick={() => openEditForm(owner)}>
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
              {editingOwner ? 'تعديل المالك' : 'إضافة مالك جديد'}
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              {editingOwner ? 'قم بتعديل بيانات المالك' : 'أدخل بيانات المالك الجديد'}
            </p>
          </div>
        </div>

        {/* Owner Info Card */}
        <Card>
          <CardContent className="p-6">
            <div className="grid gap-4">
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
          </CardContent>
        </Card>

        {/* Document Upload Card */}
        <Card>
          <CardHeader>
            <CardTitle>وثائق المالك</CardTitle>
          </CardHeader>
          <CardContent>
            <DocumentUploader entityType="owner" entityId={editingOwner?.id} />
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex gap-3">
          <Button variant="outline" onClick={handleBack}>
            إلغاء
          </Button>
          <Button onClick={handleSubmit} disabled={saving}>
            {saving && <Loader2 className="size-4 animate-spin ml-2" />}
            {saving ? 'جاري الحفظ...' : editingOwner ? 'تحديث' : 'إضافة'}
          </Button>
        </div>
      </div>
    );
  }

  // ─── Detail View ─────────────────────────────────────────────
  if (view === 'detail' && selectedOwner) {
    return (
      <div className="space-y-6 p-4 md:p-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={handleBack}>
            <ArrowRight className="size-5" />
          </Button>
          <div className="flex items-center gap-3 flex-1">
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xl shrink-0">
              {selectedOwner.name.charAt(0)}
            </div>
            <div>
              <h1 className="text-2xl font-bold">{selectedOwner.name}</h1>
              <p className="text-muted-foreground text-sm">بيانات المالك التفصيلية</p>
            </div>
          </div>
          <div className="flex gap-2 shrink-0">
            <Button variant="outline" size="sm" className="gap-2" onClick={() => openEditForm(selectedOwner)}>
              <Edit2 className="size-4" />
              تعديل
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="gap-2 text-destructive hover:text-destructive"
              onClick={() => {
                handleDelete(selectedOwner.id).then(() => {
                  handleBack();
                });
              }}
            >
              <Trash2 className="size-4" />
              حذف
            </Button>
          </div>
        </div>

        {detailLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-40 w-full" />
          </div>
        ) : (
          <>
            {/* Contact Info Card */}
            <Card>
              <CardHeader>
                <CardTitle>معلومات الاتصال</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <Phone className="size-4 text-primary" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">الهاتف</p>
                      <p className="text-sm font-medium" dir="ltr">{selectedOwner.phone}</p>
                    </div>
                  </div>

                  {selectedOwner.phone2 && (
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                        <Phone className="size-4 text-primary" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">هاتف ثانوي</p>
                        <p className="text-sm font-medium" dir="ltr">{selectedOwner.phone2}</p>
                      </div>
                    </div>
                  )}

                  {selectedOwner.email && (
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                        <Mail className="size-4 text-primary" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">البريد الإلكتروني</p>
                        <p className="text-sm font-medium" dir="ltr">{selectedOwner.email}</p>
                      </div>
                    </div>
                  )}

                  {selectedOwner.address && (
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                        <MapPin className="size-4 text-primary" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">العنوان</p>
                        <p className="text-sm font-medium">{selectedOwner.address}</p>
                      </div>
                    </div>
                  )}

                  {selectedOwner.idNumber && (
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                        <FileText className="size-4 text-primary" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">رقم الهوية</p>
                        <p className="text-sm font-medium" dir="ltr">{selectedOwner.idNumber}</p>
                      </div>
                    </div>
                  )}
                </div>

                {selectedOwner.notes && (
                  <div className="mt-4 pt-4 border-t">
                    <p className="text-xs text-muted-foreground mb-1">ملاحظات</p>
                    <p className="text-sm whitespace-pre-wrap">{selectedOwner.notes}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Owner's Properties */}
            {selectedOwner.properties && selectedOwner.properties.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Building2 className="size-5" />
                    العقارات ({selectedOwner.properties.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {selectedOwner.properties.map((property: Property) => (
                      <div key={property.id} className="flex items-center justify-between p-3 rounded-lg border text-sm hover:bg-muted/50 transition-colors cursor-pointer group"
                        onClick={() => navigateToDetail({ page: 'properties', detailId: property.id, entityType: 'property' })}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-medium truncate">{property.title}</p>
                          <p className="text-xs text-muted-foreground">{property.city}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 mr-3">
                          <div className="text-left">
                            <p className="text-xs font-medium">
                              {property.price.toLocaleString()} {property.currency}
                            </p>
                            <p className="text-xs text-muted-foreground">{property.propertyType}</p>
                          </div>
                          <Eye className="size-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Owner's Cars */}
            {selectedOwner.cars && selectedOwner.cars.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Car className="size-5" />
                    السيارات ({selectedOwner.cars.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {selectedOwner.cars.map((car: Car) => (
                      <div key={car.id} className="flex items-center justify-between p-3 rounded-lg border text-sm hover:bg-muted/50 transition-colors cursor-pointer group"
                        onClick={() => navigateToDetail({ page: 'cars', detailId: car.id, entityType: 'car' })}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-medium truncate">{car.title}</p>
                          <p className="text-xs text-muted-foreground">{car.make} {car.model} {car.year && `(${car.year})`}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 mr-3">
                          <div className="text-left">
                            <p className="text-xs font-medium">
                              {car.price.toLocaleString()} {car.currency}
                            </p>
                          </div>
                          <Eye className="size-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Documents */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="size-5" />
                  الوثائق
                </CardTitle>
              </CardHeader>
              <CardContent>
                {documentsLoading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                  </div>
                ) : ownerDocuments.length > 0 ? (
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {ownerDocuments.map((doc: Document) => (
                      <div key={doc.id} className="flex items-center gap-3 p-3 rounded-lg border text-sm hover:bg-muted/50 transition-colors">
                        <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center shrink-0">
                          <FileText className="size-4 text-muted-foreground" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{doc.fileName}</p>
                          <p className="text-xs text-muted-foreground">
                            {doc.fileType}
                            {doc.fileSize && ` — ${(doc.fileSize / 1024).toFixed(1)} KB`}
                          </p>
                        </div>
                        <Button variant="ghost" size="icon" className="size-8 shrink-0">
                          <Download className="size-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-6">
                    لا توجد وثائق مسجلة لهذا المالك
                  </p>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>
    );
  }

  // Fallback — should never reach here
  return null;
}
