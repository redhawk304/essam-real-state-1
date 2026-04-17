'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Building2,
  Search,
  Plus,
  Edit2,
  Trash2,
  Eye,
  MapPin,
  BedDouble,
  Bath,
  Layers,
  Maximize,
  Filter,
  ImageIcon,
  Film,
  ChevronLeft,
  ChevronRight,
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
import { Separator } from '@/components/ui/separator';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  PROPERTY_TYPE_LABELS,
  STATUS_LABELS,
  STATUS_COLORS,
  CURRENCY_SYMBOLS,
  CURRENCY_LABELS,
  PROPERTY_OWNERSHIP_TYPE_LABELS,
} from '@/lib/constants';
import type { Property, Owner, ItemStatus, PropertyType, Currency, PropertyOwnershipType } from '@/lib/types';
import { MediaUploader, type MediaUploaderHandle } from '@/components/shared/media-uploader';
import { DocumentUploader, type DocumentUploaderHandle } from '@/components/shared/document-uploader';
import { MediaManager } from '@/components/shared/media-manager';
import { DocumentManager } from '@/components/shared/document-manager';
import { PaginationControls } from '@/components/shared/pagination-controls';
import { MapPicker } from '@/components/shared/map-picker';
import { MapView } from '@/components/shared/map-view';
import { toast } from 'sonner';
import { useAppStore } from '@/store/app-store';

// Placeholder image
const PLACEHOLDER_IMG = '/placeholder-property.svg';

// Page transition variants
const pageVariants = {
  initial: { opacity: 0, x: 20 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -20 },
};

export default function PropertiesPage() {
  const { navigationTarget, clearNavigationTarget, pendingAction, setPendingAction } = useAppStore();
  const [view, setView] = useState<'list' | 'form' | 'detail'>('list');
  const [properties, setProperties] = useState<Property[]>([]);
  const [owners, setOwners] = useState<Owner[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterCity, setFilterCity] = useState<string>('all');
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showFilters, setShowFilters] = useState(false);
  const [saving, setSaving] = useState(false);
  const [cardSlides, setCardSlides] = useState<Record<string, number>>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const mediaUploaderRef = useRef<MediaUploaderHandle>(null);
  const docUploaderRef = useRef<DocumentUploaderHandle>(null);

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    propertyType: 'apartment' as PropertyType,
    ownershipType: '' as PropertyOwnershipType,
    address: '',
    city: '',
    latitude: '' as string,
    longitude: '' as string,
    area: '',
    rooms: '',
    bathrooms: '',
    floor: '',
    description: '',
    price: '',
    currency: 'SYP' as Currency,
    status: 'available_for_rent' as ItemStatus,
    ownerId: '',
  });

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [propsRes, ownersRes] = await Promise.all([
        fetch('/api/properties'),
        fetch('/api/owners'),
      ]);
      if (propsRes.ok) {
        const data = await propsRes.json();
        setProperties(Array.isArray(data) ? data : data.data || []);
      }
      if (ownersRes.ok) {
        const data = await ownersRes.json();
        setOwners(Array.isArray(data) ? data : data.data || []);
      }
    } catch {
      toast.error('فشل في تحميل بيانات العقارات');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Handle cross-page navigation target
  useEffect(() => {
    if (navigationTarget && navigationTarget.page === 'properties' && navigationTarget.detailId) {
      const targetId = navigationTarget.detailId;
      // Try to find in already loaded data first
      const found = properties.find((p) => p.id === targetId);
      if (found) {
        setSelectedProperty(found);
        setCurrentImageIndex(0);
        setView('detail');
        clearNavigationTarget();
      } else {
        // Fetch the specific property from API
        fetch(`/api/properties/${targetId}`)
          .then((res) => res.ok ? res.json() : null)
          .then((data) => {
            if (data) {
              const prop = data.data || data;
              setSelectedProperty(prop);
              setCurrentImageIndex(0);
              setView('detail');
            }
          })
          .catch(() => {
            toast.error('فشل في تحميل بيانات العقار');
          })
          .finally(() => clearNavigationTarget());
      }
    }
  }, [navigationTarget, properties, clearNavigationTarget]);

  // Handle pending action (e.g. "add" from dashboard quick actions)
  useEffect(() => {
    if (pendingAction && pendingAction.page === 'properties' && pendingAction.action === 'add') {
      openAddForm();
      setPendingAction(null);
    }
  }, [pendingAction, setPendingAction]);

  // Filtered properties
  const filteredProperties = properties.filter((p) => {
    const matchSearch =
      !searchQuery ||
      p.title.includes(searchQuery) ||
      p.address.includes(searchQuery) ||
      p.city.includes(searchQuery) ||
      p.owner?.name.includes(searchQuery);
    const matchStatus = filterStatus === 'all' || p.status === filterStatus;
    const matchType = filterType === 'all' || p.propertyType === filterType;
    const matchCity = filterCity === 'all' || p.city === filterCity;
    return matchSearch && matchStatus && matchType && matchCity;
  });

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filteredProperties.length / itemsPerPage));
  const paginatedProperties = filteredProperties.slice(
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

  // Unique cities
  const cities = [...new Set(properties.map((p) => p.city).filter(Boolean))];

  const formatPrice = (amount: number, currency: Currency) => {
    return `${amount.toLocaleString()} ${CURRENCY_SYMBOLS[currency] || currency}`;
  };

  const resetForm = () => {
    setFormData({
      title: '',
      propertyType: 'apartment',
      ownershipType: '',
      address: '',
      city: '',
      latitude: '',
      longitude: '',
      area: '',
      rooms: '',
      bathrooms: '',
      floor: '',
      description: '',
      price: '',
      currency: 'SYP',
      status: 'available_for_rent',
      ownerId: '',
    });
    setEditingProperty(null);
    mediaUploaderRef.current?.clearAll();
    docUploaderRef.current?.clearAll();
  };

  const openAddForm = () => {
    resetForm();
    setView('form');
  };

  const openEditForm = (property: Property) => {
    setEditingProperty(property);
    setFormData({
      title: property.title,
      propertyType: property.propertyType,
      ownershipType: property.ownershipType || '',
      address: property.address,
      city: property.city,
      latitude: property.latitude?.toString() || '',
      longitude: property.longitude?.toString() || '',
      area: property.area?.toString() || '',
      rooms: property.rooms?.toString() || '',
      bathrooms: property.bathrooms?.toString() || '',
      floor: property.floor?.toString() || '',
      description: property.description || '',
      price: property.price.toString(),
      currency: property.currency,
      status: property.status,
      ownerId: property.ownerId,
    });
    setView('form');
  };

  const openDetailView = async (property: Property) => {
    // Fetch full property details to ensure documents are included
    try {
      const res = await fetch(`/api/properties/${property.id}`);
      if (res.ok) {
        const data = await res.json();
        const fullProperty = data.data || data;
        setSelectedProperty(fullProperty);
        setCurrentImageIndex(0);
        setView('detail');
      } else {
        toast.error('فشل في تحميل تفاصيل العقار');
      }
    } catch (error) {
      console.error('Error fetching full property details:', error);
      toast.error('فشل في تحميل تفاصيل العقار');
    }
  };

  const handleSubmit = async () => {
    if (!formData.title || !formData.address || !formData.city || !formData.price || !formData.ownerId) {
      toast.error('يرجى ملء جميع الحقول المطلوبة');
      return;
    }

    try {
      setSaving(true);
      const body = {
        ...formData,
        area: formData.area ? Number(formData.area) : undefined,
        rooms: formData.rooms ? Number(formData.rooms) : undefined,
        bathrooms: formData.bathrooms ? Number(formData.bathrooms) : undefined,
        floor: formData.floor ? Number(formData.floor) : undefined,
        price: Number(formData.price),
        latitude: formData.latitude ? Number(formData.latitude) : undefined,
        longitude: formData.longitude ? Number(formData.longitude) : undefined,
      };

      const url = editingProperty ? `/api/properties/${editingProperty.id}` : '/api/properties';
      const method = editingProperty ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        const result = await res.json();
        const newPropertyId = result.data?.id;

        // Upload staged media and documents if creating new
        if (!editingProperty && newPropertyId) {
          const mediaPromise = mediaUploaderRef.current?.uploadAll(newPropertyId, 'property');
          const docPromise = docUploaderRef.current?.uploadAll(newPropertyId, 'property');
          await Promise.all([mediaPromise, docPromise].filter(Boolean));
        }

        toast.success(editingProperty ? 'تم تحديث العقار بنجاح' : 'تم إضافة العقار بنجاح');
        setView('list');
        resetForm();
        fetchData();
      } else {
        const err = await res.json();
        toast.error(err.error || 'حدث خطأ أثناء الحفظ');
      }
    } catch {
      toast.error('فشل في حفظ العقار');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذا العقار؟')) return;
    try {
      const res = await fetch(`/api/properties/${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('تم حذف العقار بنجاح');
        setView('list');
        setSelectedProperty(null);
        fetchData();
      } else {
        toast.error('فشل في حذف العقار');
      }
    } catch {
      toast.error('فشل في حذف العقار');
    }
  };

  const handleStatusChange = async (property: Property, newStatus: ItemStatus) => {
    try {
      const res = await fetch(`/api/properties/${property.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...property, status: newStatus }),
      });
      if (res.ok) {
        toast.success(`تم تغيير حالة العقار إلى: ${STATUS_LABELS[newStatus]}`);
        // Refresh the selected property for detail view
        const propsRes = await fetch('/api/properties');
        if (propsRes.ok) {
          const data = await propsRes.json();
          const props = Array.isArray(data) ? data : data.data || [];
          setProperties(props);
          const updated = props.find((p: Property) => p.id === property.id);
          if (updated) setSelectedProperty(updated);
        }
      } else {
        toast.error('فشل في تغيير الحالة');
      }
    } catch {
      toast.error('فشل في تغيير الحالة');
    }
  };

  // Property card skeleton
  const PropertyCardSkeleton = () => (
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

  const getFirstImage = (property: Property) => {
    if (property.media && property.media.length > 0) {
      return property.media[0].filePath;
    }
    return PLACEHOLDER_IMG;
  };

  return (
    <div className="p-4 md:p-6">
      <AnimatePresence mode="wait">
        {/* ============ LIST VIEW ============ */}
        {view === 'list' && (
          <motion.div
            key="list"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            {/* Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h1 className="text-2xl md:text-3xl font-bold">العقارات</h1>
                <p className="text-muted-foreground mt-1">إدارة العقارات المتاحة</p>
              </div>
              <Button onClick={openAddForm} className="gap-2 self-start">
                <Plus className="size-4" />
                إضافة عقار
              </Button>
            </div>

            {/* Search and Filters */}
            <div className="space-y-3">
              <div className="flex gap-3">
                <div className="relative flex-1">
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                  <Input
                    placeholder="بحث بالعنوان، العنوان، المدينة، المالك..."
                    value={searchQuery}
                    onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                    className="pr-10"
                  />
                </div>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setShowFilters(!showFilters)}
                >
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
                      <Select value={filterType} onValueChange={(v) => { setFilterType(v); setCurrentPage(1); }}>
                        <SelectTrigger className="w-[160px]">
                          <SelectValue placeholder="نوع العقار" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">كل الأنواع</SelectItem>
                          {(Object.entries(PROPERTY_TYPE_LABELS) as [PropertyType, string][]).map(([key, label]) => (
                            <SelectItem key={key} value={key}>{label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Select value={filterCity} onValueChange={(v) => { setFilterCity(v); setCurrentPage(1); }}>
                        <SelectTrigger className="w-[160px]">
                          <SelectValue placeholder="المدينة" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">كل المدن</SelectItem>
                          {cities.map((city) => (
                            <SelectItem key={city} value={city}>{city}</SelectItem>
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
              عرض {filteredProperties.length} من {properties.length} عقار
            </div>

            {/* Property Grid */}
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <PropertyCardSkeleton key={i} />
                ))}
              </div>
            ) : filteredProperties.length === 0 ? (
              <div className="text-center py-16">
                <Building2 className="size-16 text-muted-foreground/50 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-muted-foreground">لا توجد عقارات</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  {searchQuery || filterStatus !== 'all' || filterType !== 'all'
                    ? 'جرّب تعديل عوامل التصفية'
                    : 'ابدأ بإضافة أول عقار'}
                </p>
                {!searchQuery && filterStatus === 'all' && filterType === 'all' && (
                  <Button onClick={openAddForm} className="mt-4 gap-2">
                    <Plus className="size-4" />
                    إضافة عقار
                  </Button>
                )}
              </div>
            ) : (
              <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {paginatedProperties.map((property, i) => (
                  <motion.div
                    key={property.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.03 }}
                  >
                    <Card className="overflow-hidden hover:shadow-lg transition-all duration-200 group">
                      {/* Media Carousel */}
                      <div className="relative h-48 bg-muted overflow-hidden">
                        {property.media && property.media.length > 0 ? (
                          <>
                            {/* Current slide */}
                            {property.media[(cardSlides[property.id] || 0)]?.fileType === 'video' ? (
                              <video
                                src={property.media[cardSlides[property.id] || 0].filePath}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                muted
                                preload="metadata"
                              />
                            ) : (
                              <img
                                src={property.media[cardSlides[property.id] || 0].filePath}
                                alt={property.title}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                onError={(e) => {
                                  (e.target as HTMLImageElement).src = PLACEHOLDER_IMG;
                                }}
                              />
                            )}

                            {/* Video icon on current slide */}
                            {property.media[cardSlides[property.id] || 0]?.fileType === 'video' && (
                              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 size-10 rounded-full bg-black/50 flex items-center justify-center pointer-events-none">
                                <Film className="size-5 text-white" />
                              </div>
                            )}

                            {/* Navigation arrows */}
                            {property.media.length > 1 && (
                              <>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setCardSlides((prev) => ({
                                      ...prev,
                                      [property.id]: ((prev[property.id] || 0) - 1 + property.media!.length) % property.media!.length,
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
                                      [property.id]: ((prev[property.id] || 0) + 1) % property.media!.length,
                                    }));
                                  }}
                                  className="absolute left-1.5 top-1/2 -translate-y-1/2 size-7 rounded-full bg-black/40 hover:bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                  <ChevronLeft className="size-3.5" />
                                </button>
                              </>
                            )}

                            {/* Slide counter + media type */}
                            {property.media.length > 1 && (
                              <div className="absolute top-2 left-2 bg-black/60 text-white rounded-full px-2 py-0.5 text-xs flex items-center gap-1">
                                {property.media[cardSlides[property.id] || 0]?.fileType === 'video' ? (
                                  <Film className="size-3" />
                                ) : (
                                  <ImageIcon className="size-3" />
                                )}
                                {(cardSlides[property.id] || 0) + 1}/{property.media.length}
                              </div>
                            )}

                            {/* Dot indicators */}
                            {property.media.length > 1 && (
                              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
                                {property.media.map((m, idx) => (
                                  <button
                                    key={m.id}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setCardSlides((prev) => ({ ...prev, [property.id]: idx }));
                                    }}
                                    className={`w-1.5 h-1.5 rounded-full transition-all ${
                                      idx === (cardSlides[property.id] || 0)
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
                        <Badge className={`absolute top-2 right-2 ${STATUS_COLORS[property.status]}`}>
                          {STATUS_LABELS[property.status]}
                        </Badge>
                      </div>

                      {/* Content */}
                      <CardContent className="p-4 space-y-3">
                        <div>
                          <h3 className="font-semibold text-sm line-clamp-1">{property.title}</h3>
                          <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
                            <MapPin className="size-3 shrink-0" />
                            <span className="line-clamp-1">{property.address}, {property.city}</span>
                          </div>
                        </div>

                        {/* Price */}
                        <div className="text-lg font-bold text-primary">
                          {formatPrice(property.price, property.currency)}
                        </div>

                        {/* Property Info */}
                        <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                          {property.rooms && (
                            <span className="flex items-center gap-1">
                              <BedDouble className="size-3" /> {property.rooms} غرف
                            </span>
                          )}
                          {property.bathrooms && (
                            <span className="flex items-center gap-1">
                              <Bath className="size-3" /> {property.bathrooms} حمام
                            </span>
                          )}
                          {property.area && (
                            <span className="flex items-center gap-1">
                              <Maximize className="size-3" /> {property.area} م²
                            </span>
                          )}
                          {property.floor && (
                            <span className="flex items-center gap-1">
                              <Layers className="size-3" /> الطابق {property.floor}
                            </span>
                          )}
                        </div>

                        {/* Type and Owner */}
                        <div className="flex items-center justify-between">
                          <Badge variant="outline" className="text-xs">
                            {PROPERTY_TYPE_LABELS[property.propertyType]}
                          </Badge>
                          {property.owner && (
                            <span className="text-xs text-muted-foreground">{property.owner.name}</span>
                          )}
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-1 pt-2 border-t">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="gap-1 text-xs flex-1"
                            onClick={() => openDetailView(property)}
                          >
                            <Eye className="size-3" />
                            عرض
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="gap-1 text-xs flex-1"
                            onClick={() => openEditForm(property)}
                          >
                            <Edit2 className="size-3" />
                            تعديل
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="gap-1 text-xs text-destructive hover:text-destructive"
                            onClick={() => handleDelete(property.id)}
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
                  totalItems={filteredProperties.length}
                  itemsPerPage={itemsPerPage}
                  onPageChange={handlePageChange}
                  onItemsPerPageChange={handleItemsPerPageChange}
                />
              </>
            )}
          </motion.div>
        )}

        {/* ============ FORM VIEW ============ */}
        {view === 'form' && (
          <motion.div
            key="form"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            {/* Header with back button */}
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => { setView('list'); resetForm(); }}
              >
                <ArrowRight className="size-5" />
              </Button>
              <div>
                <h1 className="text-2xl font-bold">{editingProperty ? 'تعديل العقار' : 'إضافة عقار جديد'}</h1>
                <p className="text-sm text-muted-foreground">{editingProperty ? 'قم بتعديل بيانات العقار' : 'أدخل بيانات العقار الجديد'}</p>
              </div>
            </div>

            {/* Form Card */}
            <Card>
              <CardContent className="p-6">
                <div className="grid gap-4">
                                    <div className="space-y-2">
                 

                    
                    <Label>العنوان *</Label>
                    <Input
                      value={formData.address}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      placeholder="العنوان التفصيلي"
                    />
                  </div>

                  {/* Google Maps / Location Picker */}
                  <MapPicker
                    latitude={formData.latitude ? Number(formData.latitude) : null}
                    longitude={formData.longitude ? Number(formData.longitude) : null}
                    address={formData.address}
                    onLocationSelect={(lat, lng, addr) => {
                      setFormData({
                        ...formData,
                        latitude: lat.toString(),
                        longitude: lng.toString(),
                        address: addr || formData.address,
                      });
                    }}
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label>عنوان العقار *</Label>
                      <Input
                        value={formData.title}
                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                        placeholder="مثال: شقة فاخرة في المزة"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>نوع العقار *</Label>
                      <Select value={formData.propertyType} onValueChange={(v: PropertyType) => setFormData({ ...formData, propertyType: v })}>
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {(Object.entries(PROPERTY_TYPE_LABELS) as [PropertyType, string][]).map(([key, label]) => (
                            <SelectItem key={key} value={key}>{label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>الملكية *</Label>
                      <Select value={formData.ownershipType} onValueChange={(v: PropertyOwnershipType) => setFormData({ ...formData, ownershipType: v })}>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="اختر نوع الملكية" />
                        </SelectTrigger>
                        <SelectContent>
                          {(Object.entries(PROPERTY_OWNERSHIP_TYPE_LABELS) as [PropertyOwnershipType, string][]).map(([key, label]) => (
                            <SelectItem key={key} value={key}>{label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>



                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                     
                      <Label>المدينة *</Label>
                      <Input
                        value={formData.city}
                        onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                        placeholder="مثال: دمشق"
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

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div className="space-y-2">
                      <Label>المساحة (م²)</Label>
                      <Input
                        type="number"
                        value={formData.area}
                        onChange={(e) => setFormData({ ...formData, area: e.target.value })}
                        placeholder="0"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>الغرف</Label>
                      <Input
                        type="number"
                        value={formData.rooms}
                        onChange={(e) => setFormData({ ...formData, rooms: e.target.value })}
                        placeholder="0"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>الحمامات</Label>
                      <Input
                        type="number"
                        value={formData.bathrooms}
                        onChange={(e) => setFormData({ ...formData, bathrooms: e.target.value })}
                        placeholder="0"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>الطابق</Label>
                      <Input
                        type="number"
                        value={formData.floor}
                        onChange={(e) => setFormData({ ...formData, floor: e.target.value })}
                        placeholder="0"
                      />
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
                      placeholder="وصف تفصيلي للعقار..."
                      rows={3}
                    />
                  </div>
                  </div>
               
              </CardContent>
            </Card>

            {/* Media Section */}
            {editingProperty ? (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ImageIcon className="size-5" />
                    إدارة الصور والفيديو
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <MediaManager entityType="property" entityId={editingProperty.id} />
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
                  <MediaUploader ref={mediaUploaderRef} entityType="property" />
                </CardContent>
              </Card>
            )}

            {/* Documents Section */}
            {editingProperty ? (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="size-5" />
                    إدارة الوثائق
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <DocumentManager entityType="property" entityId={editingProperty.id} />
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
                  <DocumentUploader ref={docUploaderRef} entityType="property" />
                </CardContent>
              </Card>
            )}

            {/* Action Buttons */}
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => { setView('list'); resetForm(); }}>
                إلغاء
              </Button>
              <Button onClick={handleSubmit} disabled={saving}>
                {saving ? 'جاري الحفظ...' : editingProperty ? 'تحديث' : 'إضافة'}
              </Button>
            </div>
          </motion.div>
        )}

        {/* ============ DETAIL VIEW ============ */}
        {view === 'detail' && selectedProperty && (
          <motion.div
            key="detail"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            {/* Header with back button */}
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => { setView('list'); setSelectedProperty(null); }}
              >
                <ArrowRight className="size-5" />
              </Button>
              <div className="flex-1  min-w-0">
                <h1 className="text-2xl font-bold truncate">{selectedProperty.title}</h1>
                <p className="text-sm text-muted-foreground">
                  {selectedProperty.address}, {selectedProperty.city}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-2"
                  onClick={() => openEditForm(selectedProperty)}
                >
                  <Edit2 className="size-4" />
                  تعديل
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  className="gap-2"
                  onClick={() => handleDelete(selectedProperty.id)}
                >
                  <Trash2 className="size-4" />
                  حذف
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column:   Details and Map */}
              
              <div className="lg:col-span-1 space-y-6">
                {/* Property Details */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">معلومات العقار</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">النوع</span>
                      <span className="text-sm font-medium">{PROPERTY_TYPE_LABELS[selectedProperty.propertyType]}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">الملكية</span>
                      <span className="text-sm font-medium">{PROPERTY_OWNERSHIP_TYPE_LABELS[selectedProperty.ownershipType || 'TABU']}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">الحالة</span>
                      <Badge className={STATUS_COLORS[selectedProperty.status]}>
                        {STATUS_LABELS[selectedProperty.status]}
                      </Badge>
                    </div>
                    <Separator />
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">السعر</span>
                      <span className="text-sm font-bold">
                        {formatPrice(selectedProperty.price, selectedProperty.currency)}
                      </span>
                    </div>
                    {selectedProperty.area && (
                      <>
                        <Separator />
                        <div className="flex justify-between">
                          <span className="text-sm text-muted-foreground">المساحة</span>
                          <span className="text-sm">{selectedProperty.area} م²</span>
                        </div>
                      </>
                    )}
                    {selectedProperty.rooms && (
                      <>
                        <Separator />
                        <div className="flex justify-between">
                          <span className="text-sm text-muted-foreground">الغرف</span>
                          <span className="text-sm">{selectedProperty.rooms}</span>
                        </div>
                      </>
                    )}
                    {selectedProperty.bathrooms && (
                      <>
                        <Separator />
                        <div className="flex justify-between">
                          <span className="text-sm text-muted-foreground">الحمامات</span>
                          <span className="text-sm">{selectedProperty.bathrooms}</span>
                        </div>
                      </>
                    )}
                    {selectedProperty.floor != null && (
                      <>
                        <Separator />
                        <div className="flex justify-between">
                          <span className="text-sm text-muted-foreground">الطابق</span>
                          <span className="text-sm">{selectedProperty.floor}</span>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>

                {/* Owner Details */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">مالك العقار</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">الاسم</span>
                      <span className="text-sm font-medium">{selectedProperty.owner?.name || '—'}</span>
                    </div>
                    {selectedProperty.owner?.phone && (
                      <>
                        <Separator />
                        <div className="flex justify-between">
                          <span className="text-sm text-muted-foreground">هاتف المالك</span>
                          <span className="text-sm">{selectedProperty.owner.phone}</span>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>

                {/* Description */}
                {selectedProperty.description && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">الوصف</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                        {selectedProperty.description}
                      </p>
                    </CardContent>
                  </Card>
                )}

                

                {/* Status Change Actions */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">تغيير الحالة</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {(Object.entries(STATUS_LABELS) as [ItemStatus, string][]).map(([key, label]) => (
                        <Button
                          key={key}
                          variant={selectedProperty.status === key ? 'default' : 'outline'}
                          size="sm"
                          disabled={selectedProperty.status === key}
                          onClick={() => handleStatusChange(selectedProperty, key)}
                        >
                          {label}
                        </Button>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
              

              {/* Right Column: Media Gallery */}
              {/* the end of right  */}
              <div className="lg:col-span-2 space-y-6">
                {selectedProperty.media && selectedProperty.media.length > 0 && (
                  <Card>
                    <CardContent className="p-4">
                      <div className="space-y-3">
                        <div className="relative h-80 lg:h-96 rounded-lg overflow-hidden bg-muted">
                          {selectedProperty.media[currentImageIndex].fileType === 'video' ? (
                            <video
                              src={selectedProperty.media[currentImageIndex].filePath}
                              controls
                              autoPlay
                              className="w-full h-full object-contain"
                              onError={(e) => {
                                (e.target as HTMLVideoElement).poster = PLACEHOLDER_IMG;
                              }}
                            />
                          ) : (
                            <img
                              src={selectedProperty.media[currentImageIndex].filePath}
                              alt={selectedProperty.title}
                              className="w-full h-full object-contain"
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = PLACEHOLDER_IMG;
                              }}
                            />
                          )}
                          {selectedProperty.media.length > 1 && (
                            <>
                              <Button
                                variant="secondary"
                                size="icon"
                                className="absolute right-2 top-1/2 -translate-y-1/2"
                                onClick={() => setCurrentImageIndex((i) => i - 1 < 0 ? selectedProperty.media!.length - 1 : i - 1)}
                              >
                                <ChevronRight className="size-4" />
                              </Button>
                              <Button
                                variant="secondary"
                                size="icon"
                                className="absolute left-2 top-1/2 -translate-y-1/2"
                                onClick={() => setCurrentImageIndex((i) => i + 1 >= selectedProperty.media!.length ? 0 : i + 1)}
                              >
                                <ChevronLeft className="size-4" />
                              </Button>
                              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-black/60 text-white rounded-full px-3 py-1 text-xs">
                                {currentImageIndex + 1} / {selectedProperty.media.length}
                              </div>
                            </>
                          )}
                        </div>
                        <div className="flex gap-2 overflow-x-auto pb-1">
                          {selectedProperty.media.map((m, idx) => (
                            <div
                              key={m.id}
                              className={`relative w-20 h-20 rounded-md overflow-hidden cursor-pointer border-2 shrink-0 ${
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
                                <img
                                  src={m.filePath}
                                  alt=""
                                  className="w-full h-full object-cover"
                                  onError={(e) => {
                                    (e.target as HTMLImageElement).src = PLACEHOLDER_IMG;
                                  }}
                                />
                              )}
                              {m.fileType === 'video' && (
                                <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                                  <div className="size-8 rounded-full bg-white/90 flex items-center justify-center">
                                    <Film className="size-4 text-black" />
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
                {selectedProperty.media && selectedProperty.media.length === 0 && (
                  <Card>
                    <CardContent className="p-4">
                      <div className="h-64 sm:h-80 flex items-center justify-center bg-muted rounded-lg">
                        <ImageIcon className="size-16 text-muted-foreground/50" />
                      </div>
                    </CardContent>
                  </Card>
                )}
               
                {/* Map View */}
                {selectedProperty.latitude && selectedProperty.longitude && (
                  <MapView
                    latitude={selectedProperty.latitude}
                    longitude={selectedProperty.longitude}
                    address={selectedProperty.address}
                  />
                )}
                {/* Documents List */}
                {selectedProperty.documents && selectedProperty.documents.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-base">
                        <FileText className="size-5" />
                        الوثائق ({selectedProperty.documents.length})
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {selectedProperty.documents.map((doc) => (
                          <a
                            key={doc.id}
                            href={doc.filePath}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-3 rounded-lg border p-3 hover:bg-muted/50 transition-colors"
                          >
                            <div className="flex size-9 items-center justify-center rounded-md bg-muted shrink-0">
                              <FileText className="size-4 text-muted-foreground" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium truncate">{doc.fileName}</p>
                              <p className="text-xs text-muted-foreground">
                                {doc.fileType}
                                {doc.fileSize ? ` — ${(doc.fileSize / 1024).toFixed(1)} KB` : ''}
                              </p>
                            </div>
                          </a>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
