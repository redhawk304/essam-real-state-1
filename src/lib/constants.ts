import type {
  PropertyType, ItemStatus, FuelType, TransmissionType,
  ContractType, ContractStatus, PaymentStatus, TransactionType,
  BackupFrequency, DocumentEntityType, PropertyOwnershipType
} from './types';

// Arabic Labels
export const PROPERTY_OWNERSHIP_TYPE_LABELS: Record<PropertyOwnershipType, string> = {
  TABU: 'طابو',
  CONTRACT: 'عقد ملكية',
};

export const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  apartment: 'شقة',
  house: 'منزل',
  land: 'أرض',
  commercial: 'تجاري',
  villa: 'فيلا',
  office: 'مكتب',
  shop: 'محل',
};

export const STATUS_LABELS: Record<ItemStatus, string> = {
  available_for_rent: 'متاح للإيجار',
  available_for_sale: 'متاح للبيع',
  rented: 'مؤجر',
  sold: 'مباع',
};

export const STATUS_COLORS: Record<ItemStatus, string> = {
  available_for_rent: 'bg-emerald-100 text-emerald-800',
  available_for_sale: 'bg-amber-100 text-amber-800',
  rented: 'bg-sky-100 text-sky-800',
  sold: 'bg-rose-100 text-rose-800',
};

export const FUEL_TYPE_LABELS: Record<FuelType, string> = {
  petrol: 'بنزين',
  diesel: 'ديزل',
  electric: 'كهربائي',
  hybrid: 'هجين',
};

export const TRANSMISSION_LABELS: Record<TransmissionType, string> = {
  manual: 'عادي',
  automatic: 'أوتوماتيك',
};

export const CONTRACT_TYPE_LABELS: Record<ContractType, string> = {
  sell: 'بيع',
  buy: 'شراء',
  rent: 'إيجار',
};

export const CONTRACT_TYPE_COLORS: Record<ContractType, string> = {
  sell: 'bg-amber-100 text-amber-800',
  buy: 'bg-sky-100 text-sky-800',
  rent: 'bg-emerald-100 text-emerald-800',
};

export const CONTRACT_STATUS_LABELS: Record<ContractStatus, string> = {
  active: 'نشط',
  expired: 'منتهي',
  cancelled: 'ملغى',
};

export const CONTRACT_STATUS_COLORS: Record<ContractStatus, string> = {
  active: 'bg-emerald-100 text-emerald-800',
  expired: 'bg-gray-100 text-gray-800',
  cancelled: 'bg-rose-100 text-rose-800',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: 'معلق',
  paid: 'مدفوع',
  overdue: 'متأخر',
};

export const PAYMENT_STATUS_COLORS: Record<PaymentStatus, string> = {
  pending: 'bg-amber-100 text-amber-800',
  paid: 'bg-emerald-100 text-emerald-800',
  overdue: 'bg-rose-100 text-rose-800',
};

export const TRANSACTION_TYPE_LABELS: Record<TransactionType, string> = {
  income: 'إيراد',
  expense: 'مصروف',
};

export const TRANSACTION_TYPE_COLORS: Record<TransactionType, string> = {
  income: 'bg-emerald-100 text-emerald-800',
  expense: 'bg-rose-100 text-rose-800',
};

export const BACKUP_FREQUENCY_LABELS: Record<BackupFrequency, string> = {
  daily: 'يومي',
  weekly: 'أسبوعي',
  monthly: 'شهري',
};

export const BROKER_STATUS_LABELS: Record<string, string> = {
  active: 'نشط',
  inactive: 'غير نشط',
};

export const BROKER_STATUS_COLORS: Record<string, string> = {
  active: 'bg-emerald-100 text-emerald-800',
  inactive: 'bg-gray-100 text-gray-800',
};

export const AGENT_STATUS_LABELS: Record<string, string> = {
  active: 'نشط',
  inactive: 'غير نشط',
};

export const AGENT_STATUS_COLORS: Record<string, string> = {
  active: 'bg-emerald-100 text-emerald-800',
  inactive: 'bg-gray-100 text-gray-800',
};

export const PROCESS_TYPE_LABELS: Record<string, string> = {
  sell: 'بيع',
  rent: 'إيجار',
};

export const PROCESS_TYPE_COLORS: Record<string, string> = {
  sell: 'bg-amber-100 text-amber-800',
  rent: 'bg-sky-100 text-sky-800',
};

export const COMMISSION_STATUS_LABELS: Record<string, string> = {
  pending: 'معلقة',
  paid: 'مدفوعة',
  cancelled: 'ملغاة',
};

export const COMMISSION_STATUS_COLORS: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-800',
  paid: 'bg-emerald-100 text-emerald-800',
  cancelled: 'bg-gray-100 text-gray-800',
};

export const DOCUMENT_ENTITY_LABELS: Record<DocumentEntityType, string> = {
  owner: 'مالك',
  property: 'عقار',
  car: 'سيارة',
  contract: 'عقد',
};

export const COMPANY_NAME = 'مكتب عصام';
export const COMPANY_NAME_EN = 'Essam Office';
export const COMPANY_SUBTITLE = 'للعقارات والسيارات';
export const LOGO_PATH = '/uploads/logo/company-logo.svg';

export const CURRENCY_SYMBOLS: Record<string, string> = {
  SYP: 'ل.س',
  USD: '$',
};

export const CURRENCY_LABELS: Record<string, string> = {
  SYP: 'ليرة سورية',
  USD: 'دولار أمريكي',
};

// Transaction categories
export const INCOME_CATEGORIES = [
  'إيجار عقار',
  'إيجار سيارة',
  'بيع عقار',
  'بيع سيارة',
  'عمولة',
  'أخرى',
];

export const EXPENSE_CATEGORIES = [
  'صيانة عقار',
  'صيانة سيارة',
  'رواتب',
  'إيجار المكتب',
  'كهرباء وماء',
  'مصاريف إدارية',
  'أخرى',
];

// Navigation items
export const NAV_ITEMS = [
  { id: 'dashboard', label: 'لوحة التحكم', icon: 'LayoutDashboard' },
  { id: 'properties', label: 'العقارات', icon: 'Building2' },
  { id: 'cars', label: 'السيارات', icon: 'Car' },
  { id: 'brokers', label: 'الوسطاء', icon: 'Briefcase' },
  { id: 'agents', label: 'المندوبين', icon: 'UserCog' },
  { id: 'owners', label: 'الملاك', icon: 'UserCheck' },
  { id: 'customers', label: 'العملاء', icon: 'Users' },
  { id: 'contracts', label: 'العقود', icon: 'FileText' },
  { id: 'payments', label: 'المدفوعات', icon: 'CreditCard' },
  { id: 'accounting', label: 'المحاسبة', icon: 'Calculator' },
  { id: 'backup', label: 'النسخ الاحتياطي', icon: 'Database' },
  { id: 'settings', label: 'الإعدادات', icon: 'Settings' },
];
