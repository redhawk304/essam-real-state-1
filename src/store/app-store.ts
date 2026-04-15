import { create } from 'zustand';

export type PageId = 'dashboard' | 'properties' | 'cars' | 'brokers' | 'owners' | 'customers' | 'contracts' | 'payments' | 'accounting' | 'backup';

interface AppState {
  activePage: PageId;
  setActivePage: (page: PageId) => void;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  currency: 'SYP' | 'USD';
  setCurrency: (currency: 'SYP' | 'USD') => void;
}

export const useAppStore = create<AppState>((set) => ({
  activePage: 'dashboard',
  setActivePage: (page) => set({ activePage: page }),
  sidebarOpen: true,
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  currency: 'SYP',
  setCurrency: (currency) => set({ currency }),
}));
