'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Settings,
  Save,
  Upload,
  X,
  Palette,
  Type,
  ImageIcon,
  Loader2,
  Check,
  Monitor,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { useAppStore, type AppSettingsData } from '@/store/app-store';
import { COMPANY_NAME, COMPANY_SUBTITLE, LOGO_PATH } from '@/lib/constants';
import { applyPrimaryColor, applySidebarStyle } from '@/lib/theme';

const COLOR_OPTIONS = [
  {
    name: 'emerald',
    label: 'أخضر',
    bg: 'bg-emerald-500',
    primary: 'oklch(0.596 0.145 163.225)',
    primaryLight: 'oklch(0.96 0.025 163)',
  },
  {
    name: 'blue',
    label: 'أزرق',
    bg: 'bg-blue-500',
    primary: 'oklch(0.623 0.214 259.815)',
    primaryLight: 'oklch(0.96 0.03 259)',
  },
  {
    name: 'violet',
    label: 'بنفسجي',
    bg: 'bg-violet-500',
    primary: 'oklch(0.606 0.25 292.717)',
    primaryLight: 'oklch(0.96 0.035 292)',
  },
  {
    name: 'rose',
    label: 'وردي',
    bg: 'bg-rose-500',
    primary: 'oklch(0.645 0.246 16.439)',
    primaryLight: 'oklch(0.96 0.035 16)',
  },
  {
    name: 'amber',
    label: 'عنبري',
    bg: 'bg-amber-500',
    primary: 'oklch(0.769 0.188 70.08)',
    primaryLight: 'oklch(0.96 0.035 70)',
  },
  {
    name: 'teal',
    label: 'تركوازي',
    bg: 'bg-teal-500',
    primary: 'oklch(0.704 0.191 180.699)',
    primaryLight: 'oklch(0.96 0.03 180)',
  },
  {
    name: 'orange',
    label: 'برتقالي',
    bg: 'bg-orange-500',
    primary: 'oklch(0.705 0.213 47.604)',
    primaryLight: 'oklch(0.96 0.035 47)',
  },
  {
    name: 'cyan',
    label: 'سماوي',
    bg: 'bg-cyan-500',
    primary: 'oklch(0.715 0.165 194.769)',
    primaryLight: 'oklch(0.96 0.03 194)',
  },
];

const SIDEBAR_STYLES = [
  { value: 'dark' as const, label: 'داكن', icon: '🌙', bgClass: 'bg-gray-800' },
  { value: 'light' as const, label: 'فاتح', icon: '☀️', bgClass: 'bg-gray-100' },
];

export default function SettingsPage() {
  const { settings, setSettings, settingsLoaded } = useAppStore();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Local form state
  const [companyName, setCompanyName] = useState(COMPANY_NAME);
  const [companyNameEn, setCompanyNameEn] = useState('Essam Office');
  const [subtitle, setSubtitle] = useState(COMPANY_SUBTITLE);
  const [logoPath, setLogoPath] = useState(LOGO_PATH);
  const [primaryColor, setPrimaryColor] = useState('emerald');
  const [sidebarStyle, setSidebarStyle] = useState<'dark' | 'light'>('dark');

  // Load from store when available
  useEffect(() => {
    if (settingsLoaded && settings) {
      setCompanyName(settings.companyName);
      setCompanyNameEn(settings.companyNameEn || '');
      setSubtitle(settings.subtitle || '');
      setLogoPath(settings.logoPath);
      setPrimaryColor(settings.primaryColor);
      setSidebarStyle(settings.sidebarStyle);
    }
  }, [settingsLoaded, settings]);

  const handleLogoUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate
    const validTypes = ['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      toast.error('نوع الملف غير مدعوم. يُرجى استخدام PNG, JPG, SVG أو WebP');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error('حجم الملف كبير جداً. الحد الأقصى 2MB');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/upload/logo', {
        method: 'POST',
        body: formData,
      });

      if (res.ok) {
        const json = await res.json();
        const newLogoPath = json.data?.filePath || json.filePath;
        if (newLogoPath) {
          setLogoPath(newLogoPath);
          toast.success('تم رفع الشعار بنجاح');
        } else {
          toast.error('لم يتم إرجاع مسار الشعار');
        }
      } else {
        const errData = await res.json().catch(() => null);
        toast.error(errData?.error || 'فشل في رفع الشعار');
      }
    } catch {
      toast.error('فشل في رفع الشعار');
    } finally {
      setUploading(false);
      // Reset file input
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }, []);

  const handleSave = async () => {
    if (!companyName.trim()) {
      toast.error('يرجى إدخال اسم التطبيق');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName: companyName.trim(),
          companyNameEn: companyNameEn.trim() || null,
          subtitle: subtitle.trim() || null,
          logoPath,
          primaryColor,
          sidebarStyle,
        }),
      });

      if (res.ok) {
        const json = await res.json();
        const updated = json.data || json;
        // Update the store with the new settings
        setSettings(updated as AppSettingsData);
        toast.success('تم حفظ الإعدادات بنجاح');

        // Apply visual changes
        applyPrimaryColor(primaryColor);
        applySidebarStyle(sidebarStyle);
      } else {
        const errData = await res.json().catch(() => null);
        toast.error(errData?.error || 'فشل في حفظ الإعدادات');
      }
    } catch {
      toast.error('فشل في حفظ الإعدادات');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 p-4 md:p-6 max-w-3xl">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl md:text-3xl font-bold">الإعدادات</h1>
        <p className="text-muted-foreground mt-1">تخصيص مظهر التطبيق والشعار</p>
      </div>

      {/* App Branding */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Type className="size-5" />
              معلومات التطبيق
            </CardTitle>
            <CardDescription>تعديل اسم التطبيق والوصف</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>اسم التطبيق (عربي) *</Label>
                <Input
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="مكتب عصام"
                />
              </div>
              <div className="space-y-2">
                <Label>اسم التطبيق (إنجليزي)</Label>
                <Input
                  value={companyNameEn}
                  onChange={(e) => setCompanyNameEn(e.target.value)}
                  placeholder="Essam Office"
                  dir="ltr"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>العنوان الفرعي</Label>
              <Input
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="للعقارات والسيارات"
              />
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Logo Upload */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ImageIcon className="size-5" />
              الشعار
            </CardTitle>
            <CardDescription>رفع شعار التطبيق (PNG, JPG, SVG — حتى 2MB)</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-6">
              {/* Logo Preview */}
              <div className="relative size-24 rounded-xl bg-muted flex items-center justify-center border-2 border-dashed shrink-0">
                {logoPath ? (
                  <img
                    src={logoPath}
                    alt="Logo Preview"
                    className="size-full object-contain p-2"
                  />
                ) : (
                  <ImageIcon className="size-8 text-muted-foreground/50" />
                )}
              </div>

              {/* Upload Controls */}
              <div className="flex-1 space-y-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/svg+xml,image/webp"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    className="gap-2"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                  >
                    {uploading ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Upload className="size-4" />
                    )}
                    {uploading ? 'جاري الرفع...' : 'رفع شعار جديد'}
                  </Button>
                  {logoPath && logoPath !== LOGO_PATH && (
                    <Button
                      variant="ghost"
                      className="gap-2 text-destructive hover:text-destructive"
                      onClick={() => setLogoPath(LOGO_PATH)}
                    >
                      <X className="size-4" />
                      استعادة الافتراضي
                    </Button>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  {logoPath && (
                    <span className="block truncate" dir="ltr">{logoPath}</span>
                  )}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Color Theme */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Palette className="size-5" />
              لون التطبيق الرئيسي
            </CardTitle>
            <CardDescription>اختر اللون الرئيسي للتطبيق</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-3">
              {COLOR_OPTIONS.map((color) => (
                <button
                  key={color.name}
                  onClick={() => setPrimaryColor(color.name)}
                  className="flex flex-col items-center gap-2 p-2 rounded-lg border-2 transition-all hover:shadow-md"
                  style={{
                    borderColor: primaryColor === color.name ? color.primary : 'transparent',
                    backgroundColor: primaryColor === color.name ? `${color.primaryLight}` : 'transparent',
                  }}
                >
                  <div className={`size-8 rounded-full ${color.bg} shadow-sm`} />
                  <span className="text-xs font-medium">{color.label}</span>
                  {primaryColor === color.name && (
                    <Check className="size-4" style={{ color: color.primary }} />
                  )}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Sidebar Style */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Monitor className="size-5" />
              نمط القائمة الجانبية
            </CardTitle>
            <CardDescription>اختر مظهر القائمة الجانبية</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4 max-w-md">
              {SIDEBAR_STYLES.map((style) => (
                <button
                  key={style.value}
                  onClick={() => setSidebarStyle(style.value)}
                  className={`flex flex-col items-center gap-3 p-4 rounded-xl border-2 transition-all hover:shadow-md ${
                    sidebarStyle === style.value
                      ? 'border-primary bg-primary/5'
                      : 'border-muted hover:border-muted-foreground/30'
                  }`}
                >
                  <div className={`w-full h-16 rounded-lg ${style.bgClass}`} />
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{style.icon}</span>
                    <span className="text-sm font-medium">{style.label}</span>
                    {sidebarStyle === style.value && (
                      <Check className="size-4 text-primary" />
                    )}
                  </div>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <Separator />

      {/* Save Button */}
      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={saving} className="gap-2 min-w-36">
          {saving ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Save className="size-4" />
          )}
          {saving ? 'جاري الحفظ...' : 'حفظ الإعدادات'}
        </Button>
      </div>
    </div>
  );
}
