'use client';

import { useAppStore } from '@/store/app-store';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import { Sidebar } from '@/components/layout/sidebar';
import { Header } from '@/components/layout/header';
import { useIsMobile } from '@/hooks/use-mobile';

// Dynamic imports to avoid loading all pages at once
const DashboardPage = dynamic(() => import('@/components/dashboard/dashboard-page'), { ssr: false });
const PropertiesPage = dynamic(() => import('@/components/properties/properties-page'), { ssr: false });
const CarsPage = dynamic(() => import('@/components/cars/cars-page'), { ssr: false });
const OwnersPage = dynamic(() => import('@/components/owners/owners-page'), { ssr: false });
const CustomersPage = dynamic(() => import('@/components/customers/customers-page'), { ssr: false });
const ContractsPage = dynamic(() => import('@/components/contracts/contracts-page'), { ssr: false });
const PaymentsPage = dynamic(() => import('@/components/payments/payments-page'), { ssr: false });
const AccountingPage = dynamic(() => import('@/components/accounting/accounting-page'), { ssr: false });
const BackupPage = dynamic(() => import('@/components/backup/backup-page'), { ssr: false });

const pageComponents: Record<string, React.ComponentType> = {
  dashboard: DashboardPage,
  properties: PropertiesPage,
  cars: CarsPage,
  owners: OwnersPage,
  customers: CustomersPage,
  contracts: ContractsPage,
  payments: PaymentsPage,
  accounting: AccountingPage,
  backup: BackupPage,
};

export default function Home() {
  const { activePage, sidebarOpen } = useAppStore();
  const isMobile = useIsMobile();
  const PageComponent = pageComponents[activePage];

  return (
    <div className="min-h-screen bg-background">
      {/* Sidebar */}
      <Sidebar />

      {/* Main Content — sync margin-right with sidebar width on desktop */}
      <motion.div
        initial={false}
        animate={{ marginRight: isMobile ? 0 : sidebarOpen ? 256 : 72 }}
        transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
        className="flex flex-col min-h-screen"
      >
        <Header />
        <main className="flex-1 p-4 md:p-6 overflow-auto">
          {PageComponent ? <PageComponent /> : <DashboardPage />}
        </main>
      </motion.div>
    </div>
  );
}
