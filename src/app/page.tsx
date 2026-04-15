'use client';

import { useAppStore } from '@/store/app-store';
import { motion } from 'framer-motion';
import { Sidebar } from '@/components/layout/sidebar';
import { Header } from '@/components/layout/header';
import { useIsMobile } from '@/hooks/use-mobile';
import DashboardPage from '@/components/dashboard/dashboard-page';
import PropertiesPage from '@/components/properties/properties-page';
import CarsPage from '@/components/cars/cars-page';
import BrokersPage from '@/components/brokers/brokers-page';
import AgentsPage from '@/components/agents/agents-page';
import OwnersPage from '@/components/owners/owners-page';
import CustomersPage from '@/components/customers/customers-page';
import ContractsPage from '@/components/contracts/contracts-page';
import PaymentsPage from '@/components/payments/payments-page';
import AccountingPage from '@/components/accounting/accounting-page';
import BackupPage from '@/components/backup/backup-page';

const pageComponents: Record<string, React.ComponentType> = {
  dashboard: DashboardPage,
  properties: PropertiesPage,
  cars: CarsPage,
  brokers: BrokersPage,
  agents: AgentsPage,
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
      <Sidebar />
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
