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

interface SidebarContentProps {
  collapsed?: boolean;
}

function SidebarContent({ collapsed = false }: SidebarContentProps) {
  const { activePage, setActivePage, currency, setCurrency, settings, settingsLoaded } = useAppStore();

  // Use dynamic settings with fallback to constants
  const companyName = settingsLoaded ? settings.companyName : COMPANY_NAME;
  const subtitle = settingsLoaded ? (settings.subtitle || '') : COMPANY_SUBTITLE;
  const logoPath = settingsLoaded ? settings.logoPath : LOGO_PATH;

  return (
    <div className="flex h-full flex-col">
      {/* Logo & Company Name */}
      <div className={cn(
        'flex flex-col items-center gap-2 pt-6 pb-4',
        collapsed ? 'px-3' : 'px-4',
      )}>
        <div className={cn(
          'relative rounded-xl bg-sidebar-accent/50 flex items-center justify-center shrink-0',
          collapsed ? 'size-10 p-1' : 'size-14 p-1.5',
        )}>
          <img
            src={logoPath}
            alt={companyName}
            className="size-full object-contain"
          />
        </div>
        <AnimatePresence>
          {!collapsed && (
            <motion.div
              className="text-center overflow-hidden"
              initial={{ opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: 'auto' }}
              exit={{ opacity: 0, width: 0 }}
              transition={{ duration: 0.2, ease: 'easeInOut' }}
            >
              <h1 className="text-lg font-bold text-sidebar-foreground whitespace-nowrap">{companyName}</h1>
              {subtitle && <p className="text-xs text-sidebar-foreground/70 whitespace-nowrap">{subtitle}</p>}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <Separator className="bg-sidebar-border" />

      {/* Navigation */}
      <nav className={cn(
        'flex-1 overflow-y-auto py-4 space-y-1',
        collapsed ? 'px-2' : 'px-3',
      )}>
        {NAV_ITEMS.map((item) => {
          const Icon = iconMap[item.icon];
          const isActive = activePage === item.id;

          // Collapsed: icon-only centered button with tooltip
          if (collapsed) {
            return (
              <Tooltip key={item.id}>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setActivePage(item.id as PageId)}
                    className={cn(
                      'w-full h-10 text-sm transition-all duration-200',
                      'text-sidebar-foreground/80 hover:text-sidebar-foreground hover:bg-sidebar-accent/60',
                      isActive && 'bg-sidebar-accent text-sidebar-foreground shadow-sm'
                    )}
                  >
                    <Icon className={cn('size-5', isActive && 'text-sidebar-primary')} />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="left" className="font-sans">
                  {item.label}
                </TooltipContent>
              </Tooltip>
            );
          }

          // Expanded: icon + label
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
      <div className={cn(
        'py-4',
        collapsed ? 'px-2 flex justify-center' : 'px-4',
      )}>
        {collapsed ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setCurrency(currency === 'SYP' ? 'USD' : 'SYP')}
                className="text-sidebar-foreground/80 hover:text-sidebar-foreground hover:bg-sidebar-accent/60"
              >
                <span className="text-xs font-bold">{CURRENCY_SYMBOLS[currency]}</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent side="left" className="font-sans">
              {currency === 'SYP' ? 'ليرة سورية' : 'دولار أمريكي'}
            </TooltipContent>
          </Tooltip>
        ) : (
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
        )}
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
          <SidebarContent collapsed={false} />
        </SheetContent>
      </Sheet>
    );
  }

  const collapsed = !sidebarOpen;

  // Desktop: fixed sidebar
  return (
    <motion.aside
      initial={false}
      animate={{ width: sidebarOpen ? 256 : 72 }}
      transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
      className="fixed top-0 right-0 z-30 hidden md:flex h-screen flex-col bg-sidebar border-l border-sidebar-border overflow-hidden"
    >
      <div className="flex-1 overflow-hidden">
        <SidebarContent collapsed={collapsed} />
      </div>

      {/* Collapse toggle */}
      <div className="p-2 border-t border-sidebar-border">
        <Tooltip>
          <TooltipTrigger asChild>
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
          </TooltipTrigger>
          <TooltipContent side="left" className="font-sans">
            {sidebarOpen ? 'تصغير القائمة' : 'توسيع القائمة'}
          </TooltipContent>
        </Tooltip>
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
