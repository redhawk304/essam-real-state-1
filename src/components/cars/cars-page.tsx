'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Car,
  Search,
  Plus,
  Edit2,
  Trash2,
  Eye,
  Filter,
  ImageIcon,
  Film,
  ChevronLeft,
  ChevronRight,
  Gauge,
  Fuel,
  Settings2,
  ArrowRight,
  FileText,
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
  STATUS_LABELS,
  STATUS_COLORS,
  CURRENCY_SYMBOLS,
  CURRENCY_LABELS,
  FUEL_TYPE_LABELS,
  TRANSMISSION_LABELS,
} from '@/lib/constants';
import type { Car as CarType, Owner, ItemStatus, FuelType, TransmissionType, Currency } from '@/lib/types';
import { MediaUploader, type MediaUploaderHandle } from '@/components/shared/media-uploader';
import { DocumentUploader, type DocumentUploaderHandle } from '@/components/shared/document-uploader';
import { MediaManager } from '@/components/shared/media-manager';
import { DocumentManager } from '@/components/shared/document-manager';
import { PaginationControls } from '@/components/shared/pagination-controls';
import { toast } from 'sonner';
import { useAppStore } from '@/store/app-store';

const PLACEHOLDER_IMG = '/placeholder-car.svg';

export default function CarsPage() {
  const { navigationTarget, clearNavigationTarget, pendingAction, setPendingAction } = useAppStore();
  const [cars, setCars] = useState<CarType[]>([]);
  const [owners, setOwners] = useState<Owner[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [showFilters, setShowFilters] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // View state
  const [view, setView] = useState<'list' | 'form' | 'detail'>('list');
  const [editingCar, setEditingCar] = useState<CarType | null>(null);
  const [selectedCar, setSelectedCar] = useState<CarType | null>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [saving, setSaving] = useState(false);
  const [cardSlides, setCardSlides] = useState<Record<string, number>>({});

  const mediaUploaderRef = useRef<MediaUploaderHandle>(null);
  const docUploaderRef = useRef<DocumentUploaderHandle>(null);

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    make: '',
    model: '',
    year: '',
    color: '',
    mileage: '',
    fuelType: 'petrol' as FuelType,
    transmission: 'manual' as TransmissionType,
    description: '',
    price: '',
    currency: 'SYP' as Currency,
    status: 'available_for_rent' as ItemStatus,
    ownerId: '',
  });

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [carsRes, ownersRes] = await Promise.all([
        fetch('/api/cars'),
        fetch('/api/owners'),
      ]);
      if (carsRes.ok) {
        const data = await carsRes.json();
        setCars(Array.isArray(data) ? data : data.data || []);
      }
      if (ownersRes.ok) {
        const data = await ownersRes.json();
        setOwners(Array.isArray(data) ? data : data.data || []);
      }
    } catch {
      toast.error('فشل في تحميل بيانات السيارات');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Handle cross-page navigation target
  useEffect(() => {
    if (navigationTarget && navigationTarget.page === 'cars' && navigationTarget.detailId) {
      const targetId = navigationTarget.detailId;
      // Try to find in already loaded data first
      const found = cars.find((c) => c.id === targetId);
      if (found) {
        setSelectedCar(found);
        setCurrentImageIndex(0);
        setView('detail');
        clearNavigationTarget();
      } else {
        // Fetch the specific car from API
        fetch(`/api/cars/${targetId}`)
          .then((res) => res.ok ? res.json() : null)
          .then((data) => {
            if (data) {
              const car = data.data || data;
              setSelectedCar(car);
              setCurrentImageIndex(0);
              setView('detail');
            }
          })
          .catch(() => {
            toast.error('فشل في تحميل بيانات السيارة');
          })
          .finally(() => clearNavigationTarget());
      }
    }
  }, [navigationTarget, cars, clearNavigationTarget]);

  // Handle pending action (e.g. "add" from dashboard quick actions)
  useEffect(() => {
    if (pendingAction && pendingAction.page === 'cars' && pendingAction.action === 'add') {
      openAddForm();
      setPendingAction(null);
    }
  }, [pendingAction, setPendingAction]);

  const filteredCars = cars.filter((c) => {
    const matchSearch =
      !searchQuery ||
      c.title.includes(searchQuery) ||
      c.make.includes(searchQuery) ||
      c.model.includes(searchQuery) ||
      c.year?.toString().includes(searchQuery) ||
      c.owner?.name.includes(searchQuery);
    const matchStatus = filterStatus === 'all' || c.status === filterStatus;
    return matchSearch && matchStatus;
  });

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filteredCars.length / itemsPerPage));
  const paginatedCars = filteredCars.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const handleItemsPerPageChange = (size: number) => {
    setItemsPerPage(size);
    setCurrentPage(1);
  };

  const formatPrice = (amount: number, currency: Currency) => {
    return `${amount.toLocaleString()} ${CURRENCY_SYMBOLS[currency] || currency}`;
  };

  const resetForm = () => {
    setFormData({
      title: '',
      make: '',
      model: '',
      year: '',
      color: '',
      mileage: '',
      fuelType: 'petrol',
      transmission: 'manual',
      description: '',
      price: '',
      currency: 'SYP',
      status: 'available_for_rent',
      ownerId: '',
    });
    setEditingCar(null);
    mediaUploaderRef.current?.clearAll();
    docUploaderRef.current?.clearAll();
  };

  const openAddForm = () => {
    resetForm();
    setView('form');
  };

  const openEditForm = (car: CarType) => {
    setEditingCar(car);
    setFormData({
      title: car.title,
      make: car.make,
      model: car.model,
      year: car.year?.toString() || '',
      color: car.color || '',
      mileage: car.mileage?.toString() || '',
      fuelType: car.fuelType || 'petrol',
      transmission: car.transmission || 'manual',
      description: car.description || '',
      price: car.price.toString(),
      currency: car.currency,
      status: car.status,
      ownerId: car.ownerId,
    });
    setView('form');
  };

  const openDetailView = (car: CarType) => {
    setSelectedCar(car);
    setCurrentImageIndex(0);
    setView('detail');
  };

  const handleSubmit = async () => {
    if (!formData.title || !formData.make || !formData.model || !formData.price || !formData.ownerId) {
      toast.error('يرجى ملء جميع الحقول المطلوبة');
      return;
    }

    try {
      setSaving(true);
      const body = {
        ...formData,
        year: formData.year ? Number(formData.year) : undefined,
        mileage: formData.mileage ? Number(formData.mileage) : undefined,
        price: Number(formData.price),
      };

      const url = editingCar ? `/api/cars/${editingCar.id}` : '/api/cars';
      const method = editingCar ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        const result = await res.json();
        const newCarId = result.data?.id;

        // Upload staged media and documents if creating new
        if (!editingCar && newCarId) {
          const mediaPromise = mediaUploaderRef.current?.uploadAll(newCarId, 'car');
          const docPromise = docUploaderRef.current?.uploadAll(newCarId, 'car');
          await Promise.all([mediaPromise, docPromise].filter(Boolean));
        }

        toast.success(editingCar ? 'تم تحديث السيارة بنجاح' : 'تم إضافة السيارة بنجاح');
        setView('list');
        resetForm();
        fetchData();
      } else {
        const err = await res.json();
        toast.error(err.error || 'حدث خطأ أثناء الحفظ');
      }
    } catch {
      toast.error('فشل في حفظ السيارة');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذه السيارة؟')) return;
    try {
      const res = await fetch(`/api/cars/${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('تم حذف السيارة بنجاح');
        fetchData();
      } else {
        toast.error('فشل في حذف السيارة');
      }
    } catch {
      toast.error('فشل في حذف السيارة');
    }
  };

  const handleStatusChange = async (car: CarType, newStatus: ItemStatus) => {
    try {
      const res = await fetch(`/api/cars/${car.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...car, status: newStatus }),
      });
      if (res.ok) {
        toast.success(`تم تغيير حالة السيارة إلى: ${STATUS_LABELS[newStatus]}`);
        fetchData();
        // Update the selectedCar in detail view if it's the same car
        if (selectedCar?.id === car.id) {
          setSelectedCar({ ...car, status: newStatus });
        }
      } else {
        toast.error('فشل في تغيير الحالة');
      }
    } catch {
      toast.error('فشل في تغيير الحالة');
    }
  };

  const CarCardSkeleton = () => (
    <Card className="overflow-hidden">
      <Skeleton className="h-48 w-full rounded-none" />
      <CardContent className="p-4 space-y-3">
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-1/2" />
        <div className="flex gap-2">
          <Skeleton className="h-6 w-16" />
          <Skeleton className="h-6 w-16" />
        </div>
      </CardContent>
    </Card>
  );

  const getFirstImage = (car: CarType) => {
    if (car.media && car.media.length > 0) {
      return car.media[0].filePath;
    }
    return PLACEHOLDER_IMG;
  };

  // ==================== LIST VIEW ====================
  if (view === 'list') {
    return (
      <div className="space-y-6 p-4 md:p-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">السيارات</h1>
            <p className="text-muted-foreground mt-1">إدارة السيارات المتاحة</p>
          </div>
          <Button onClick={openAddForm} className="gap-2 self-start">
            <Plus className="size-4" />
            إضافة سيارة
          </Button>
        </div>

        {/* Search and Filters */}
        <div className="space-y-3">
          <div className="flex gap-3">
            <div className="relative flex-1">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                placeholder="بحث بالعنوان، الماركة، الموديل، السنة، المالك..."
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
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
                  <Select value={filterStatus} onValueChange={(v) => { setFilterStatus(v); setCurrentPage(1); }}>
                    <SelectTrigger className="w-[160px]">
                      <SelectValue placeholder="الحالة" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">كل الحالات</SelectItem>
                      {(Object.entries(STATUS_LABELS) as [ItemStatus, string][]).map(([key, label]) => (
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
          عرض {filteredCars.length} من {cars.length} سيارة
        </div>

        {/* Car Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <CarCardSkeleton key={i} />
            ))}
          </div>
        ) : filteredCars.length === 0 ? (
          <div className="text-center py-16">
            <Car className="size-16 text-muted-foreground/50 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-muted-foreground">لا توجد سيارات</h3>
            <p className="text-sm text-muted-foreground mt-1">
              {searchQuery || filterStatus !== 'all'
                ? 'جرّب تعديل عوامل التصفية'
                : 'ابدأ بإضافة أول سيارة'}
            </p>
            {!searchQuery && filterStatus === 'all' && (
              <Button onClick={openAddForm} className="mt-4 gap-2">
                <Plus className="size-4" />
                إضافة سيارة
              </Button>
            )}
          </div>
        ) : (
          <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {paginatedCars.map((car, i) => (
              <motion.div
                key={car.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
              >
                <Card className="overflow-hidden hover:shadow-lg transition-all duration-200 group">
                  {/* Media Carousel */}
                  <div className="relative h-48 bg-muted overflow-hidden">
                    {car.media && car.media.length > 0 ? (
                      <>
                        {car.media[(cardSlides[car.id] || 0)]?.fileType === 'video' ? (
                          <video
                            src={car.media[cardSlides[car.id] || 0].filePath}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            muted
                            preload="metadata"
                          />
                        ) : (
                          <img
                            src={car.media[cardSlides[car.id] || 0].filePath}
                            alt={car.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = PLACEHOLDER_IMG;
                            }}
                          />
                        )}

                        {car.media[cardSlides[car.id] || 0]?.fileType === 'video' && (
                          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 size-10 rounded-full bg-black/50 flex items-center justify-center pointer-events-none">
                            <Film className="size-5 text-white" />
                          </div>
                        )}

                        {car.media.length > 1 && (
                          <>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setCardSlides((prev) => ({
                                  ...prev,
                                  [car.id]: ((prev[car.id] || 0) - 1 + car.media!.length) % car.media!.length,
                                }));
                              }}
                              className="absolute right-1.5 top-1/2 -translate-y-1/2 size-7 rounded-full bg-black/40 hover:bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <ChevronRight className="size-3.5" />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setCardSlides((prev) => ({
                                  ...prev,
                                  [car.id]: ((prev[car.id] || 0) + 1) % car.media!.length,
                                }));
                              }}
                              className="absolute left-1.5 top-1/2 -translate-y-1/2 size-7 rounded-full bg-black/40 hover:bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <ChevronLeft className="size-3.5" />
                            </button>
                          </>
                        )}

                        {car.media.length > 1 && (
                          <div className="absolute top-2 left-2 bg-black/60 text-white rounded-full px-2 py-0.5 text-xs flex items-center gap-1">
                            {car.media[cardSlides[car.id] || 0]?.fileType === 'video' ? (
                              <Film className="size-3" />
                            ) : (
                              <ImageIcon className="size-3" />
                            )}
                            {(cardSlides[car.id] || 0) + 1}/{car.media.length}
                          </div>
                        )}

                        {car.media.length > 1 && (
                          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
                            {car.media.map((m, idx) => (
                              <button
                                key={m.id}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setCardSlides((prev) => ({ ...prev, [car.id]: idx }));
                                }}
                                className={`w-1.5 h-1.5 rounded-full transition-all ${
                                  idx === (cardSlides[car.id] || 0)
                                    ? 'bg-white w-4'
                                    : 'bg-white/50'
                                }`}
                              />
                            ))}
                          </div>
                        )}
                      </>
                    ) : (
                      <img src={PLACEHOLDER_IMG} alt="" className="w-full h-full object-cover" />
                    )}
                    <Badge className={`absolute top-2 right-2 ${STATUS_COLORS[car.status]}`}>
                      {STATUS_LABELS[car.status]}
                    </Badge>
                  </div>

                  {/* Content */}
                  <CardContent className="p-4 space-y-3">
                    <div>
                      <h3 className="font-semibold text-sm line-clamp-1">{car.title}</h3>
                      <div className="text-xs text-muted-foreground mt-1">
                        {car.make} {car.model} {car.year && `(${car.year})`}
                      </div>
                    </div>

                    {/* Price */}
                    <div className="text-lg font-bold text-primary">
                      {formatPrice(car.price, car.currency)}
                    </div>

                    {/* Car Info */}
                    <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                      {car.mileage && (
                        <span className="flex items-center gap-1">
                          <Gauge className="size-3" /> {car.mileage.toLocaleString()} كم
                        </span>
                      )}
                      {car.fuelType && (
                        <span className="flex items-center gap-1">
                          <Fuel className="size-3" /> {FUEL_TYPE_LABELS[car.fuelType]}
                        </span>
                      )}
                      {car.transmission && (
                        <span className="flex items-center gap-1">
                          <Settings2 className="size-3" /> {TRANSMISSION_LABELS[car.transmission]}
                        </span>
                      )}
                      {car.color && (
                        <span className="flex items-center gap-1">
                          <span className="size-3 rounded-full border" style={{ backgroundColor: car.color }} />
                          {car.color}
                        </span>
                      )}
                    </div>

                    {/* Owner */}
                    {car.owner && (
                      <div className="text-xs text-muted-foreground">
                        المالك: {car.owner.name}
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex items-center gap-1 pt-2 border-t">
                      <Button variant="ghost" size="sm" className="gap-1 text-xs flex-1" onClick={() => openDetailView(car)}>
                        <Eye className="size-3" />
                        عرض
                      </Button>
                      <Button variant="ghost" size="sm" className="gap-1 text-xs flex-1" onClick={() => openEditForm(car)}>
                        <Edit2 className="size-3" />
                        تعديل
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="gap-1 text-xs text-destructive hover:text-destructive"
                        onClick={() => handleDelete(car.id)}
                      >
                        <Trash2 className="size-3" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
          <PaginationControls
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={filteredCars.length}
            itemsPerPage={itemsPerPage}
            onPageChange={handlePageChange}
            onItemsPerPageChange={handleItemsPerPageChange}
          />
          </>
        )}
      </div>
    );
  }

  // ==================== FORM VIEW ====================
  if (view === 'form') {
    return (
      <div className="space-y-6 p-4 md:p-6">
        {/* Form Header */}
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => { setView('list'); resetForm(); }}>
            <ArrowRight className="size-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">{editingCar ? 'تعديل السيارة' : 'إضافة سيارة جديدة'}</h1>
            <p className="text-sm text-muted-foreground">
              {editingCar ? 'قم بتعديل بيانات السيارة' : 'أدخل بيانات السيارة الجديدة'}
            </p>
          </div>
        </div>

        {/* Basic Info Card */}
        <Card>
          <CardContent className="p-6">
            <div className="grid gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>عنوان الإعلان *</Label>
                  <Input
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="مثال: تويوتا كامري 2023"
                  />
                </div>
                <div className="space-y-2">
                  <Label>الحالة</Label>
                  <Select value={formData.status} onValueChange={(v: ItemStatus) => setFormData({ ...formData, status: v })}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.entries(STATUS_LABELS) as [ItemStatus, string][]).map(([key, label]) => (
                        <SelectItem key={key} value={key}>{label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>الماركة *</Label>
                  <Input
                    value={formData.make}
                    onChange={(e) => setFormData({ ...formData, make: e.target.value })}
                    placeholder="مثال: تويوتا"
                  />
                </div>
                <div className="space-y-2">
                  <Label>الموديل *</Label>
                  <Input
                    value={formData.model}
                    onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                    placeholder="مثال: كامري"
                  />
                </div>
                <div className="space-y-2">
                  <Label>سنة الصنع</Label>
                  <Input
                    type="number"
                    value={formData.year}
                    onChange={(e) => setFormData({ ...formData, year: e.target.value })}
                    placeholder="2024"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="space-y-2">
                  <Label>اللون</Label>
                  <Input
                    value={formData.color}
                    onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                    placeholder="أبيض"
                  />
                </div>
                <div className="space-y-2">
                  <Label>المسافة (كم)</Label>
                  <Input
                    type="number"
                    value={formData.mileage}
                    onChange={(e) => setFormData({ ...formData, mileage: e.target.value })}
                    placeholder="0"
                  />
                </div>
                <div className="space-y-2">
                  <Label>نوع الوقود</Label>
                  <Select value={formData.fuelType} onValueChange={(v: FuelType) => setFormData({ ...formData, fuelType: v })}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.entries(FUEL_TYPE_LABELS) as [FuelType, string][]).map(([key, label]) => (
                        <SelectItem key={key} value={key}>{label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>ناقل الحركة</Label>
                  <Select value={formData.transmission} onValueChange={(v: TransmissionType) => setFormData({ ...formData, transmission: v })}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.entries(TRANSMISSION_LABELS) as [TransmissionType, string][]).map(([key, label]) => (
                        <SelectItem key={key} value={key}>{label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>السعر *</Label>
                  <Input
                    type="number"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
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
                  <Label>المالك *</Label>
                  <Select value={formData.ownerId} onValueChange={(v) => setFormData({ ...formData, ownerId: v })}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="اختر المالك" />
                    </SelectTrigger>
                    <SelectContent>
                      {owners.map((owner) => (
                        <SelectItem key={owner.id} value={owner.id}>{owner.name}</SelectItem>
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
                  placeholder="وصف تفصيلي للسيارة..."
                  rows={3}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Media Section */}
        {editingCar ? (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ImageIcon className="size-5" />
                إدارة الصور والفيديو
              </CardTitle>
            </CardHeader>
            <CardContent>
              <MediaManager entityType="car" entityId={editingCar.id} />
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ImageIcon className="size-5" />
                الصور والفيديو
                <span className="text-xs font-normal text-muted-foreground">
                  (سيتم رفعها بعد الحفظ)
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <MediaUploader ref={mediaUploaderRef} entityType="car" />
            </CardContent>
          </Card>
        )}

        {/* Documents Section */}
        {editingCar ? (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="size-5" />
                إدارة الوثائق
              </CardTitle>
            </CardHeader>
            <CardContent>
              <DocumentManager entityType="car" entityId={editingCar.id} />
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="size-5" />
                الوثائق
                <span className="text-xs font-normal text-muted-foreground">
                  (سيتم رفعها بعد الحفظ)
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <DocumentUploader ref={docUploaderRef} entityType="car" />
            </CardContent>
          </Card>
        )}

        {/* Action Buttons */}
        <div className="flex gap-3">
          <Button variant="outline" onClick={() => { setView('list'); resetForm(); }}>
            إلغاء
          </Button>
          <Button onClick={handleSubmit} disabled={saving}>
            {saving ? 'جاري الحفظ...' : editingCar ? 'تحديث' : 'إضافة'}
          </Button>
        </div>
      </div>
    );
  }

  // ==================== DETAIL VIEW ====================
  if (view === 'detail' && selectedCar) {
    return (
      <div className="space-y-6 p-4 md:p-6">
        {/* Detail Header */}
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => { setView('list'); setSelectedCar(null); }}>
            <ArrowRight className="size-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">{selectedCar.title}</h1>
            <p className="text-sm text-muted-foreground">
              {selectedCar.make} {selectedCar.model} {selectedCar.year && `(${selectedCar.year})`}
            </p>
          </div>
        </div>

        {/* Media Gallery */}
        {selectedCar.media && selectedCar.media.length > 0 && (
          <Card>
            <CardContent className="p-6">
              <div className="space-y-3">
                <div className="relative h-64 sm:h-80 rounded-lg overflow-hidden bg-muted">
                  {selectedCar.media[currentImageIndex].fileType === 'video' ? (
                    <video
                      src={selectedCar.media[currentImageIndex].filePath}
                      controls
                      autoPlay
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <img
                      src={selectedCar.media[currentImageIndex].filePath}
                      alt={selectedCar.title}
                      className="w-full h-full object-contain"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = PLACEHOLDER_IMG;
                      }}
                    />
                  )}
                  {selectedCar.media.length > 1 && (
                    <>
                      <Button
                        variant="secondary"
                        size="icon"
                        className="absolute right-2 top-1/2 -translate-y-1/2"
                        onClick={() => setCurrentImageIndex((i) => i - 1 < 0 ? selectedCar.media!.length - 1 : i - 1)}
                      >
                        <ChevronRight className="size-4" />
                      </Button>
                      <Button
                        variant="secondary"
                        size="icon"
                        className="absolute left-2 top-1/2 -translate-y-1/2"
                        onClick={() => setCurrentImageIndex((i) => i + 1 >= selectedCar.media!.length ? 0 : i + 1)}
                      >
                        <ChevronLeft className="size-4" />
                      </Button>
                      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-black/60 text-white rounded-full px-3 py-1 text-xs">
                        {currentImageIndex + 1} / {selectedCar.media.length}
                      </div>
                    </>
                  )}
                </div>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {selectedCar.media.map((m, idx) => (
                    <div
                      key={m.id}
                      className={`relative w-16 h-16 rounded-md overflow-hidden cursor-pointer border-2 shrink-0 ${
                        idx === currentImageIndex ? 'border-primary' : 'border-transparent'
                      }`}
                      onClick={() => setCurrentImageIndex(idx)}
                    >
                      {m.fileType === 'video' ? (
                        <video
                          src={m.filePath}
                          className="w-full h-full object-cover"
                          muted
                          preload="metadata"
                        />
                      ) : (
                        <img src={m.filePath} alt="" className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).src = PLACEHOLDER_IMG; }} />
                      )}
                      {m.fileType === 'video' && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                          <div className="size-6 rounded-full bg-white/90 flex items-center justify-center">
                            <Film className="size-3 text-black" />
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* No media fallback */}
        {(!selectedCar.media || selectedCar.media.length === 0) && (
          <Card>
            <CardContent className="p-6">
              <div className="h-48 sm:h-64 rounded-lg bg-muted flex items-center justify-center">
                <Car className="size-16 text-muted-foreground/30" />
              </div>
            </CardContent>
          </Card>
        )}

        {/* Car Details Card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">تفاصيل السيارة</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid sm:grid-cols-2 gap-6">
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">الحالة</span>
                  <Badge className={STATUS_COLORS[selectedCar.status]}>{STATUS_LABELS[selectedCar.status]}</Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">السعر</span>
                  <span className="text-sm font-bold">{formatPrice(selectedCar.price, selectedCar.currency)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">الماركة</span>
                  <span className="text-sm">{selectedCar.make}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">الموديل</span>
                  <span className="text-sm">{selectedCar.model}</span>
                </div>
                {selectedCar.year && (
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">سنة الصنع</span>
                    <span className="text-sm">{selectedCar.year}</span>
                  </div>
                )}
              </div>
              <div className="space-y-3">
                {selectedCar.color && (
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">اللون</span>
                    <span className="text-sm flex items-center gap-1">
                      <span className="size-3 rounded-full border" style={{ backgroundColor: selectedCar.color }} />
                      {selectedCar.color}
                    </span>
                  </div>
                )}
                {selectedCar.mileage && (
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">المسافة</span>
                    <span className="text-sm">{selectedCar.mileage.toLocaleString()} كم</span>
                  </div>
                )}
                {selectedCar.fuelType && (
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">الوقود</span>
                    <span className="text-sm">{FUEL_TYPE_LABELS[selectedCar.fuelType]}</span>
                  </div>
                )}
                {selectedCar.transmission && (
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">ناقل الحركة</span>
                    <span className="text-sm">{TRANSMISSION_LABELS[selectedCar.transmission]}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">المالك</span>
                  <span className="text-sm font-medium">{selectedCar.owner?.name || '—'}</span>
                </div>
              </div>
            </div>

            {selectedCar.description && (
              <div className="space-y-2 mt-6 pt-6 border-t">
                <Label>الوصف</Label>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">{selectedCar.description}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Status Change Card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">تغيير الحالة</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {(Object.entries(STATUS_LABELS) as [ItemStatus, string][]).map(([key, label]) => (
                <Button
                  key={key}
                  variant={selectedCar.status === key ? 'default' : 'outline'}
                  size="sm"
                  disabled={selectedCar.status === key}
                  onClick={() => handleStatusChange(selectedCar, key)}
                >
                  {label}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Documents Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="size-5" />
              وثائق السيارة
            </CardTitle>
          </CardHeader>
          <CardContent>
            <DocumentManager entityType="car" entityId={selectedCar.id} />
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex gap-3">
          <Button variant="outline" onClick={() => openEditForm(selectedCar)} className="gap-2">
            <Edit2 className="size-4" />
            تعديل
          </Button>
          <Button
            variant="outline"
            className="gap-2 text-destructive hover:text-destructive"
            onClick={() => {
              handleDelete(selectedCar.id);
              setView('list');
              setSelectedCar(null);
            }}
          >
            <Trash2 className="size-4" />
            حذف
          </Button>
        </div>
      </div>
    );
  }

  // Fallback - should not reach here
  return null;
}
