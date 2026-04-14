'use client';

import React from 'react';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { MobileMenuButton } from '@/components/layout/sidebar';
import { useAppStore } from '@/store/app-store';
import { NAV_ITEMS, CURRENCY_SYMBOLS } from '@/lib/constants';

export function Header() {
  const { activePage, currency } = useAppStore();

  const currentPage = NAV_ITEMS.find((item) => item.id === activePage);

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-4 border-b bg-background/80 backdrop-blur-md px-4 md:px-6">
      {/* Mobile Menu Button */}
      <MobileMenuButton />

      {/* Breadcrumb */}
      <Breadcrumb className="flex-1">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="#" className="text-muted-foreground hover:text-foreground">
              {NAV_ITEMS[0].label}
            </BreadcrumbLink>
          </BreadcrumbItem>
          {activePage !== 'dashboard' && (
            <>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>{currentPage?.label}</BreadcrumbPage>
              </BreadcrumbItem>
            </>
          )}
        </BreadcrumbList>
      </Breadcrumb>

      {/* Search */}
      <div className="hidden sm:flex relative max-w-xs flex-1">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
        <Input
          type="search"
          placeholder="بحث..."
          className="h-9 pr-9 pl-3 bg-muted/50 border-transparent focus-visible:border-input focus-visible:bg-background"
          dir="rtl"
        />
      </div>

      {/* Currency Badge */}
      <Badge variant="outline" className="gap-1.5 font-medium shrink-0">
        <span className="text-xs">{CURRENCY_SYMBOLS[currency]}</span>
        <span>{currency}</span>
      </Badge>
    </header>
  );
}
