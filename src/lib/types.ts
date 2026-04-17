// Common types for the application
export type Currency = 'SYP' | 'USD';

export type PropertyType = 'apartment' | 'house' | 'land' | 'commercial' | 'villa' | 'office' | 'shop';

export type ItemStatus = 'available_for_rent' | 'available_for_sale' | 'rented' | 'sold';

export type ContractType = 'sell' | 'buy' | 'rent';

export type ContractStatus = 'active' | 'expired' | 'cancelled';

export type PaymentStatus = 'pending' | 'paid' | 'overdue';

export type TransactionType = 'income' | 'expense';

export type FuelType = 'petrol' | 'diesel' | 'electric' | 'hybrid';

export type TransmissionType = 'manual' | 'automatic';

export type MediaType = 'image' | 'video';

export type DocumentEntityType = 'owner' | 'property' | 'car' | 'contract';

export type BackupFrequency = 'daily' | 'weekly' | 'monthly';

export type BrokerStatus = 'active' | 'inactive';

export type AgentStatus = 'active' | 'inactive';

export type ProcessType = 'sell' | 'rent';

export type CommissionStatus = 'pending' | 'paid' | 'cancelled';

export interface CurrencyAmount {
  amount: number;
  currency: Currency;
}

// Database types
export interface Owner {
  id: string;
  name: string;
  phone: string;
  phone2?: string;
  email?: string;
  address?: string;
  idNumber?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  properties?: Property[];
  cars?: Car[];
}

export type PropertyOwnershipType = 'TABU' | 'CONTRACT';

export interface Property {
  id: string;
  title: string;
  propertyType: PropertyType;
  ownershipType?: PropertyOwnershipType;
  address: string;
  city: string;
  latitude?: number;
  longitude?: number;
  area?: number;
  rooms?: number;
  bathrooms?: number;
  floor?: number;
  description?: string;
  price: number;
  currency: Currency;
  status: ItemStatus;
  ownerId: string;
  owner?: Owner;
  createdAt: string;
  updatedAt: string;
  contracts?: RentalContract[];
  documents?: Document[];
  media?: Media[];
}

export interface Car {
  id: string;
  title: string;
  make: string;
  model: string;
  year?: number;
  color?: string;
  mileage?: number;
  fuelType?: FuelType;
  transmission?: TransmissionType;
  description?: string;
  price: number;
  currency: Currency;
  status: ItemStatus;
  ownerId: string;
  owner?: Owner;
  ownershipType?: PropertyOwnershipType;
  createdAt: string;
  updatedAt: string;
  contracts?: RentalContract[];
  documents?: Document[];
  media?: Media[];
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  phone2?: string;
  email?: string;
  address?: string;
  idNumber?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  contracts?: RentalContract[];
}

export interface Agent {
  id: string;
  name: string;
  phone: string;
  phone2?: string;
  email?: string;
  address?: string;
  idNumber?: string;
  notes?: string;
  defaultCommissionRate: number;
  defaultCommissionAmount?: number;
  defaultCommissionCurrency: Currency;
  status: AgentStatus;
  createdAt: string;
  updatedAt: string;
  _count?: {
    contracts: number;
  };
}

export interface RentalContract {
  id: string;
  contractNumber: string;
  contractType: ContractType;
  propertyId?: string;
  carId?: string;
  customerId: string;
  ownerId: string;
  brokerId?: string;
  agentId?: string;
  contractDate?: string;
  startDate?: string;
  endDate?: string;
  monthlyAmount?: number;
  currency: Currency;
  depositAmount: number;
  depositCurrency: Currency;
  totalPrice?: number;
  totalPriceCurrency?: string;
  commissionRate?: number;
  commissionAmount?: number;
  commissionCurrency?: string;
  agentCommissionRate?: number;
  agentCommissionAmount?: number;
  agentCommissionCurrency?: string;
  notes?: string;
  status: ContractStatus;
  createdAt: string;
  updatedAt: string;
  property?: Property;
  car?: Car;
  customer?: Customer;
  owner?: Owner;
  broker?: Broker;
  agent?: Agent;
  payments?: Payment[];
}

export interface Payment {
  id: string;
  contractId: string;
  amount: number;
  currency: Currency;
  dueDate: string;
  paidDate?: string;
  status: PaymentStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  contract?: RentalContract;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  currency: Currency;
  category?: string;
  description?: string;
  referenceId?: string;
  date: string;
  createdAt: string;
  updatedAt: string;
}

export interface Document {
  id: string;
  entityType: DocumentEntityType;
  entityId: string;
  fileName: string;
  filePath: string;
  fileType: string;
  fileSize?: number;
  sortOrder: number;
  createdAt: string;
}

export interface Media {
  id: string;
  entityType: 'property' | 'car';
  entityId: string;
  fileName: string;
  filePath: string;
  fileType: MediaType;
  fileSize?: number;
  sortOrder: number;
  createdAt: string;
}

export interface BackupSchedule {
  id: string;
  name: string;
  frequency: BackupFrequency;
  time: string;
  enabled: boolean;
  lastRun?: string;
  nextRun?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Broker {
  id: string;
  name: string;
  phone: string;
  phone2?: string;
  email?: string;
  address?: string;
  idNumber?: string;
  notes?: string;
  defaultCommissionRate: number;
  status: BrokerStatus;
  createdAt: string;
  updatedAt: string;
  commissions?: Commission[];
  _count?: {
    commissions: number;
  };
}

export interface Commission {
  id: string;
  brokerId: string;
  entityType: 'property' | 'car';
  entityId: string;
  customerId?: string;
  ownerId?: string;
  processType: ProcessType;
  totalAmount: number;
  commissionRate: number;
  commissionAmount: number;
  currency: Currency;
  status: CommissionStatus;
  date: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  broker?: Broker;
  customer?: Customer;
  owner?: Owner;
}

export interface BrokerAnalytics {
  brokerId: string;
  brokerName: string;
  totalCommissions: number;
  totalCommissionAmountSYP: number;
  totalCommissionAmountUSD: number;
  pendingCommissions: number;
  paidCommissions: number;
  cancelledCommissions: number;
  sellCount: number;
  rentCount: number;
  propertyCount: number;
  carCount: number;
  averageRate: number;
}

export interface DashboardStats {
  totalProperties: number;
  totalCars: number;
  totalOwners: number;
  totalCustomers: number;
  totalBrokers: number;
  activeContracts: number;
  pendingPayments: number;
  totalIncomeSYP: number;
  totalIncomeUSD: number;
  totalExpenseSYP: number;
  totalExpenseUSD: number;
  totalCommissionsSYP: number;
  totalCommissionsUSD: number;
  rentedProperties: number;
  soldProperties: number;
  rentedCars: number;
  soldCars: number;
  overduePayments: number;
  pendingBrokerCommissions: number;
}
