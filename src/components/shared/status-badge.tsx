'use client';

import React from 'react';
import { Badge } from '@/components/ui/badge';
import {
  STATUS_LABELS,
  STATUS_COLORS,
  CONTRACT_STATUS_LABELS,
  CONTRACT_STATUS_COLORS,
  PAYMENT_STATUS_LABELS,
  PAYMENT_STATUS_COLORS,
  TRANSACTION_TYPE_LABELS,
  TRANSACTION_TYPE_COLORS,
} from '@/lib/constants';
import type { ItemStatus, ContractStatus, PaymentStatus, TransactionType } from '@/lib/types';

interface StatusBadgeProps {
  status: string;
  type: 'item' | 'contract' | 'payment' | 'transaction';
  className?: string;
}

const labelMaps: Record<string, Record<string, string>> = {
  item: STATUS_LABELS as unknown as Record<string, string>,
  contract: CONTRACT_STATUS_LABELS as unknown as Record<string, string>,
  payment: PAYMENT_STATUS_LABELS as unknown as Record<string, string>,
  transaction: TRANSACTION_TYPE_LABELS as unknown as Record<string, string>,
};

const colorMaps: Record<string, Record<string, string>> = {
  item: STATUS_COLORS as unknown as Record<string, string>,
  contract: CONTRACT_STATUS_COLORS as unknown as Record<string, string>,
  payment: PAYMENT_STATUS_COLORS as unknown as Record<string, string>,
  transaction: TRANSACTION_TYPE_COLORS as unknown as Record<string, string>,
};

export function StatusBadge({ status, type, className }: StatusBadgeProps) {
  const label = labelMaps[type]?.[status] || status;
  const color = colorMaps[type]?.[status] || 'bg-muted text-muted-foreground';

  return (
    <Badge
      variant="secondary"
      className={`${color} border-0 font-medium px-2.5 py-0.5 text-xs ${className || ''}`}
    >
      {label}
    </Badge>
  );
}
