# Worklog — Contract System Overhaul (sell/buy/rent)

## Date: 2026-04-15

## Summary
Replaced the property/car-based contract type system with a new sell/buy/rent operation type system. This allows contracts to represent three distinct operation types instead of tying the contract to the item category.

## Changes Made

### 1. Prisma Schema (`prisma/schema.prisma`)
- Changed `contractType` from `property|car` to `sell|buy|rent`
- Added `contractDate DateTime?` — date the contract was signed (for buy/sell)
- Made `startDate`, `endDate`, `monthlyAmount` optional (only for rent)
- Added `totalPrice Float?` — total price (for buy/sell)
- Added `totalPriceCurrency String @default("SYP")` — currency for total price
- Pushed schema and regenerated Prisma client

### 2. TypeScript Types (`src/lib/types.ts`)
- Changed `ContractType` from `'property' | 'car'` to `'sell' | 'buy' | 'rent'`
- Added `contractDate?`, `totalPrice?`, `totalPriceCurrency?` to `RentalContract` interface
- Made `startDate`, `endDate`, `monthlyAmount` optional in interface

### 3. Constants (`src/lib/constants.ts`)
- Updated `CONTRACT_TYPE_LABELS`: `{ sell: 'بيع', buy: 'شراء', rent: 'إيجار' }`
- Added `CONTRACT_TYPE_COLORS`: `{ sell: 'bg-amber-100 text-amber-800', buy: 'bg-sky-100 text-sky-800', rent: 'bg-emerald-100 text-emerald-800' }`

### 4. Contract API (`src/app/api/contracts/route.ts`)
- Updated Zod schema: `contractType` → `z.enum(['sell', 'buy', 'rent'])`
- Made `startDate`, `endDate`, `monthlyAmount` optional
- Added `contractDate` (optional), `totalPrice` (optional), `totalPriceCurrency`
- Added conditional validation:
  - Rent: requires `startDate`, `endDate`, `monthlyAmount`
  - Sell/Buy: requires `contractDate`, `totalPrice`
- Status update on create: `rent → rented`, `sell/buy → sold`
- Requires either propertyId or carId (no longer restricts by type)

### 5. Contract [id] API (`src/app/api/contracts/[id]/route.ts`)
- Updated Zod schema with same changes
- Status revert logic: checks `contractType` to determine correct revert status:
  - `rent → available_for_rent`
  - `sell/buy → available_for_sale`
- Applied same logic to both PUT (update) and DELETE

### 6. Contract Page (`src/components/contracts/contracts-page.tsx`)
**Form:**
- First field: Contract type dropdown (sell, buy, rent)
- Shows BOTH property and car dropdowns regardless of contract type
- Available items filtered: rent → `available_for_rent`, sell/buy → `available_for_sale`
- Customer field with inline "+ عميل جديد" button for creating new customers
- Conditional fields:
  - Rent: startDate, endDate, monthlyAmount, currency, deposit
  - Sell/Buy: contractDate (date + time), totalPrice, totalPriceCurrency

**List View:**
- Cards show Handshake icon + operation type badge (sell/buy/rent)
- Item icon shows Building2/Car to indicate item type
- Dates: rent shows "start — end", buy/sell shows contract date
- Amount: rent shows monthlyAmount, buy/sell shows totalPrice
- Status badge displayed on each card

**Detail View:**
- Fixed unwrapping bug: `setSelectedContract(data.data || data)`
- Shows appropriate fields based on contract type
- Payment schedule card hidden for sell/buy contracts (only shown for rent)

### 7. Dashboard Stats
- Reviewed — no changes needed; stats API queries by item status (rented/sold), not contract type

## Database
- Ran `bun run db:push` — schema synced successfully
- Ran `bun run db:generate` — Prisma client regenerated

## Lint
- Only pre-existing errors in `keepalive.js` (not related to changes)
