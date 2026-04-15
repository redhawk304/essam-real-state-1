import { create } from 'zustand';

export type PageId = 'dashboard' | 'properties' | 'cars' | 'brokers' | 'agents' | 'owners' | 'customers' | 'contracts' | 'payments' | 'accounting' | 'backup' | 'settings';

export interface NavigationTarget {
  page: PageId;
  detailId: string;
  /** Optional type hint for the entity (e.g. 'property', 'car') */
  entityType?: string;
}

export interface AppSettingsData {
  companyName: string;
  companyNameEn: string;
  subtitle: string;
  logoPath: string;
  primaryColor: string;
  sidebarStyle: 'dark' | 'light';
}

interface AppState {
  activePage: PageId;
  setActivePage: (page: PageId) => void;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  currency: 'SYP' | 'USD';
  setCurrency: (currency: 'SYP' | 'USD') => void;
  /** Cross-page navigation: navigate to a page and open detail view for a specific entity */
  navigationTarget: NavigationTarget | null;
  navigateToDetail: (target: NavigationTarget) => void;
  clearNavigationTarget: () => void;
  /** App settings loaded from API */
  settings: AppSettingsData;
  setSettings: (settings: AppSettingsData) => void;
  settingsLoaded: boolean;
  setSettingsLoaded: (loaded: boolean) => void;
}

const DEFAULT_SETTINGS: AppSettingsData = {
  companyName: 'مكتب عصام',
  companyNameEn: 'Essam Office',
  subtitle: 'للعقارات والسيارات',
  logoPath: '/uploads/logo/company-logo.svg',
  primaryColor: 'emerald',
  sidebarStyle: 'dark',
};

export const useAppStore = create<AppState>((set) => ({
  activePage: 'dashboard',
  setActivePage: (page) => set({ activePage: page }),
  sidebarOpen: true,
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  currency: 'SYP',
  setCurrency: (currency) => set({ currency }),
  navigationTarget: null,
  navigateToDetail: (target) => set({ navigationTarget: target, activePage: target.page }),
  clearNavigationTarget: () => set({ navigationTarget: null }),
  settings: DEFAULT_SETTINGS,
  setSettings: (settings) => set({ settings }),
  settingsLoaded: false,
  setSettingsLoaded: (loaded) => set({ settingsLoaded: loaded }),
}));
