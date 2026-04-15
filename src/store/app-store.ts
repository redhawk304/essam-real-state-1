import { create } from 'zustand';

export type PageId = 'dashboard' | 'properties' | 'cars' | 'brokers' | 'agents' | 'owners' | 'customers' | 'contracts' | 'payments' | 'accounting' | 'backup';

export interface NavigationTarget {
  page: PageId;
  detailId: string;
  /** Optional type hint for the entity (e.g. 'property', 'car') */
  entityType?: string;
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
}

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
}));
