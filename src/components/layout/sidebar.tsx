'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Building2,
  Car,
  UserCheck,
  Users,
  FileText,
  CreditCard,
  Calculator,
  Database,
  Briefcase,
  UserCog,
  Settings,
  ChevronRight,
  Menu,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import {
  Sheet,
  SheetContent,
  SheetTitle,
} from '@/components/ui/sheet';
import { useAppStore, type PageId } from '@/store/app-store';
import { NAV_ITEMS, COMPANY_NAME, COMPANY_SUBTITLE, LOGO_PATH, CURRENCY_SYMBOLS } from '@/lib/constants';
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';

const iconMap: Record<string, React.ElementType> = {
  LayoutDashboard,
  Building2,
  Car,
  UserCheck,
  Users,
  FileText,
  CreditCard,
  Calculator,
  Database,
  Briefcase,
  UserCog,
  Settings,
};

function SidebarContent() {
  const { activePage, setActivePage, currency, setCurrency, settings, settingsLoaded } = useAppStore();

  // Use dynamic settings with fallback to constants
  const companyName = settingsLoaded ? settings.companyName : COMPANY_NAME;
  const subtitle = settingsLoaded ? (settings.subtitle || '') : COMPANY_SUBTITLE;
  const logoPath = settingsLoaded ? settings.logoPath : LOGO_PATH;

  return (
    <div className="flex h-full flex-col">
      {/* Logo & Company Name */}
      <div className="flex flex-col items-center gap-2 px-4 pt-6 pb-4">
        <div className="relative size-14 rounded-xl bg-sidebar-accent/50 flex items-center justify-center p-1.5">
          <img
            src={logoPath}
            alt={companyName}
            className="size-full object-contain"
          />
        </div>
        <div className="text-center">
          <h1 className="text-lg font-bold text-sidebar-foreground">{companyName}</h1>
          {subtitle && <p className="text-xs text-sidebar-foreground/70">{subtitle}</p>}
        </div>
      </div>

      <Separator className="bg-sidebar-border" />

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = iconMap[item.icon];
          const isActive = activePage === item.id;

          return (
            <Tooltip key={item.id}>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  onClick={() => setActivePage(item.id as PageId)}
                  className={cn(
                    'w-full justify-start gap-3 h-10 px-3 text-sm font-medium transition-all duration-200',
                    'text-sidebar-foreground/80 hover:text-sidebar-foreground hover:bg-sidebar-accent/60',
                    isActive && 'bg-sidebar-accent text-sidebar-foreground shadow-sm'
                  )}
                >
                  <Icon className={cn('size-5 shrink-0', isActive && 'text-sidebar-primary')} />
                  <span>{item.label}</span>
                  {isActive && (
                    <motion.div
                      layoutId="activeIndicator"
                      className="mr-auto size-1.5 rounded-full bg-sidebar-primary"
                      transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                    />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="left" className="font-sans">
                {item.label}
              </TooltipContent>
            </Tooltip>
          );
        })}
      </nav>

      <Separator className="bg-sidebar-border" />

      {/* Currency Toggle */}
      <div className="px-4 py-4">
        <div className="flex items-center justify-between rounded-lg bg-sidebar-accent/40 p-3">
          <span className="text-xs font-medium text-sidebar-foreground/70">العملة</span>
          <div className="flex items-center gap-1 rounded-md bg-sidebar p-0.5">
            {(['SYP', 'USD'] as const).map((cur) => (
              <Button
                key={cur}
                variant="ghost"
                size="sm"
                onClick={() => setCurrency(cur)}
                className={cn(
                  'h-7 px-2.5 text-xs font-medium transition-all duration-200',
                  currency === cur
                    ? 'bg-sidebar-primary text-sidebar-primary-foreground shadow-sm'
                    : 'text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-transparent'
                )}
              >
                {CURRENCY_SYMBOLS[cur]} {cur}
              </Button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function Sidebar() {
  const { sidebarOpen, setSidebarOpen } = useAppStore();
  const isMobile = useIsMobile();

  // Mobile: use Sheet (slide-in drawer from right for RTL)
  if (isMobile) {
    return (
      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetContent
          side="right"
          className="w-72 p-0 bg-sidebar border-sidebar-border [&>button]:hidden"
        >
          <SheetTitle className="sr-only">القائمة الرئيسية</SheetTitle>
          <SidebarContent />
        </SheetContent>
      </Sheet>
    );
  }

  // Desktop: fixed sidebar
  return (
    <motion.aside
      initial={false}
      animate={{ width: sidebarOpen ? 256 : 72 }}
      transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
      className="fixed top-0 right-0 z-30 hidden md:flex h-screen flex-col bg-sidebar border-l border-sidebar-border overflow-hidden"
    >
      <div className="flex-1 overflow-hidden">
        <SidebarContent />
      </div>

      {/* Collapse toggle */}
      <div className="p-2 border-t border-sidebar-border">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="w-full text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/60"
        >
          <motion.div
            animate={{ rotate: sidebarOpen ? 0 : 180 }}
            transition={{ duration: 0.3 }}
          >
            <ChevronRight className="size-4" />
          </motion.div>
        </Button>
      </div>
    </motion.aside>
  );
}

export function MobileMenuButton() {
  const { setSidebarOpen } = useAppStore();
  const isMobile = useIsMobile();

  if (!isMobile) return null;

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => setSidebarOpen(true)}
      className="text-foreground hover:bg-accent"
    >
      <Menu className="size-5" />
      <span className="sr-only">فتح القائمة</span>
    </Button>
  );
}
