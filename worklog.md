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

---
Task ID: 1
Agent: Main Agent
Task: Add Agent (مندوب) to contracts with commission tracking

Work Log:
- Added Agent model to Prisma schema (name, phone, phone2, email, address, idNumber, notes, defaultCommissionRate, status)
- Added agent fields to RentalContract: agentId, agentCommissionRate, agentCommissionAmount, agentCommissionCurrency
- Pushed schema to database and regenerated Prisma client
- Added Agent TypeScript interface and AgentStatus type
- Updated RentalContract interface with agent fields and agent relation
- Added AGENT_STATUS_LABELS and AGENT_STATUS_COLORS constants
- Added 'agents' to NAV_ITEMS with UserCog icon
- Created Agent API routes (CRUD): /api/agents and /api/agents/[id]
- Updated Contract API routes to include agent fields in create/update/list/get
- Created agents-page.tsx with list/form/detail views matching brokers page pattern
- Updated contracts-page.tsx: agent selection with inline creation, agent commission card, agent display in list cards and detail view
- Added 'agents' to PageId type in app-store.ts
- Added UserCog to sidebar iconMap and AgentsPage to pageComponents
- All APIs verified working, dev server running cleanly

Stage Summary:
- Full Agent management system implemented
- Agent can be assigned to contracts with independent commission tracking (separate from broker commission)
- Agents page accessible from sidebar navigation
- Commission auto-calculation supported (rate % → amount) for both broker and agent
---
Task ID: 1
Agent: Main
Task: Add مبلغ العمولة (flat commission amount) field to Agent create/edit form

Work Log:
- Added `defaultCommissionAmount` (Float?) and `defaultCommissionCurrency` (String, default SYP) to Agent model in Prisma schema
- Pushed schema to database with `bun run db:push`
- Updated TypeScript `Agent` interface in types.ts with new fields
- Updated `/api/agents` POST route schema validation and data creation
- Updated `/api/agents/[id]` PUT route schema validation and data update
- Updated agents-page.tsx: formData state, resetForm, openEditForm to include new fields
- Added new form section "بيانات العمولة" with 3-column grid: percentage, amount+currency, status
- Updated agent list cards to show amount badge when available
- Updated agent detail view header to show amount when available
- Updated contracts page agent selection to auto-fill commission currency from agent defaults

Stage Summary:
- Agent model now supports both percentage-based AND flat amount commission defaults
- Form UI has a dedicated commission section with مبلغ العمولة + currency selector
- All list/detail views display the flat commission amount when set
- No lint errors introduced

