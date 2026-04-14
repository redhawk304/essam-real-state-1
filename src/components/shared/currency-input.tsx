'use client';

import React, { useCallback } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { CURRENCY_SYMBOLS } from '@/lib/constants';
import type { Currency } from '@/lib/types';
import { cn } from '@/lib/utils';

interface CurrencyInputProps {
  value: string | number;
  onChange: (value: string) => void;
  currency: Currency;
  onCurrencyChange?: (currency: Currency) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  showCurrencyToggle?: boolean;
}

function formatNumber(num: string): string {
  const clean = num.replace(/[^0-9.-]/g, '');
  if (!clean) return '';
  const parts = clean.split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return parts.join('.');
}

function parseFormatted(num: string): string {
  return num.replace(/,/g, '');
}

export function CurrencyInput({
  value,
  onChange,
  currency,
  onCurrencyChange,
  placeholder = '0',
  disabled = false,
  className,
  showCurrencyToggle = true,
}: CurrencyInputProps) {
  const displayValue = typeof value === 'number' ? formatNumber(value.toString()) : formatNumber(value);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const raw = parseFormatted(e.target.value);
      onChange(raw);
    },
    [onChange]
  );

  const toggleCurrency = useCallback(() => {
    if (!onCurrencyChange) return;
    onCurrencyChange(currency === 'SYP' ? 'USD' : 'SYP');
  }, [currency, onCurrencyChange]);

  return (
    <div className={cn('flex items-center gap-0', className)}>
      <Input
        type="text"
        inputMode="numeric"
        value={displayValue}
        onChange={handleChange}
        placeholder={placeholder}
        disabled={disabled}
        dir="ltr"
        className={cn(
          'rounded-l-none text-left font-mono',
          showCurrencyToggle && 'rounded-r-none border-r-0'
        )}
      />
      {showCurrencyToggle ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={toggleCurrency}
          disabled={disabled || !onCurrencyChange}
          className="h-9 rounded-l-md rounded-r-md border-r-0 px-3 font-mono text-sm font-semibold whitespace-nowrap min-w-[72px] justify-center"
        >
          <span className="text-xs opacity-70 ml-1">{CURRENCY_SYMBOLS[currency]}</span>
          {currency}
        </Button>
      ) : (
        <div className="flex items-center h-9 rounded-l-md bg-muted border border-input border-r-0 px-3">
          <span className="text-xs font-semibold">{CURRENCY_SYMBOLS[currency]}</span>
        </div>
      )}
    </div>
  );
}
