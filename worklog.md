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

---
Task ID: 2
Agent: Main
Task: Enhance agent detail view - show contracts with full commission info + clickable navigation

Work Log:
- Added navigationTarget listener in contracts page (useEffect after openDetailView) to handle incoming cross-page navigation and open specific contract detail
- Imported useAppStore in contracts page
- Added useAppStore and navigateToDetail in agents page
- Added handleContractClick function using navigateToDetail({ page: "contracts", detailId })
- Completely rewrote agent detail view contracts list:
  - Each contract is a clickable card with hover shadow effect and arrow indicator
  - Shows contract number, type badge, status badge, customer, owner, entity title
  - Shows formatted date (rent: start date, sell/buy: contract date) and amount
  - Added commission details bar showing broker commission (amber) and agent commission (teal)
  - Shows "لم يتم تحديد عمولة المندوب" if no agent commission set
  - Added total commissions summary card at bottom (SYP + USD totals from all contracts)
  - Mobile responsive: amount shows on small screens in commission bar
- Added new icon imports: ArrowLeft, UserCheck, Calendar, CreditCard, Briefcase
- Added date-fns format import with ar locale for date formatting

Stage Summary:
- Agent detail view now shows rich contract cards with full commission breakdown
- Clicking any contract navigates to the contracts page and opens that contract detail view
- Commission summary shows total agent earnings across all contracts (SYP + USD)
- Cross-page navigation works via Zustand store navigationTarget

---
Task ID: 3
Agent: Main
Task: Fix Settings save and Logo upload

Work Log:
- Diagnosed two issues: (1) Logo upload POST /api/upload returned 400 because it required entityType/entityId for property/car media, (2) Settings save PUT returned 200 but primary color CSS wasn't applying correctly (HSL vs oklch mismatch)
- Created dedicated `/api/upload/logo/route.ts` endpoint: accepts single file upload, validates type (PNG/JPG/SVG/WebP) and size (2MB max), saves to `public/uploads/logo/`, returns `{ data: { filePath } }`
- Created shared theme utility `src/lib/theme.ts` with `applyPrimaryColor()`, `applySidebarStyle()`, and `applyTheme()` functions using proper oklch color values
- Updated `settings-page.tsx`: upload now calls `/api/upload/logo` instead of `/api/upload`, color application uses shared theme utility with oklch values
- Updated `page.tsx`: added `applyTheme()` call when settings are loaded on app start, so saved color/sidebar persist across sessions
- Defined 8 color presets (emerald, blue, violet, rose, amber, teal, orange, cyan) with complete oklch color system including primary, ring, chart, sidebar-primary variables

Stage Summary:
- Logo upload now works via dedicated `/api/upload/logo` endpoint
- Settings save persists to database and updates the Zustand store immediately
- Primary color applies correctly using oklch CSS variables that match Tailwind 4 theme system
- Sidebar style (dark/light) toggles all relevant sidebar CSS variables
- Theme is applied on app load from saved database settings

---
Task ID: 4
Agent: Main
Task: Fix and enhance Backup system - folder picker, file list, restore

Work Log:
- Diagnosed issues: `/api/backup/manual` and `/api/backup/download` endpoints didn't exist (frontend was calling 404s)
- Created 4 new API endpoints:
  - `POST /api/backup/manual` — creates timestamped backup of custom.db, keeps last 15
  - `GET /api/backup/list` — lists all backup files with fileName, fileSize, createdAt
  - `GET /api/backup/download` — returns latest backup as downloadable SQLite file
  - `POST /api/backup/restore` — restores from a specific backup file, auto-creates pre-restore backup
- Completely rewrote `backup-page.tsx` with:
  - 4 quick action cards: manual backup, save to folder (File System Access API), download latest, new schedule
  - "حفظ في مجلد" uses `window.showDirectoryPicker()` to let user choose local folder, creates backup then saves directly to chosen location (falls back to regular download on unsupported browsers like Firefox)
  - Backup files list showing all stored backups with file size, date, download button, restore button
  - Restore confirmation dialog with warning about data replacement
  - Automatic pre-restore backup before any restore operation
  - Auto page reload after successful restore
- All 4 APIs tested and verified working

Stage Summary:
- Manual backup creates timestamped .db file in public/uploads/backups/
- Folder picker uses File System Access API (Chrome/Edge) for direct save
- Backup list shows all files with size and date
- Restore with confirmation dialog and automatic pre-restore backup
- Download any individual backup file or latest one

---
Task ID: 5
Agent: Main
Task: Prepare application for download and run on local server

Work Log:
- Changed `.env` DATABASE_URL from absolute path (`file:/home/z/my-project/db/custom.db`) to relative path (`file:../db/custom.db`) for portability
- Created `.env.example` as template for fresh installs
- Created `setup.sh` — automated first-time setup script: checks Node.js 18+, detects bun/npm, creates .env, creates upload directories, installs dependencies, pushes Prisma schema, generates client, seeds sample data, builds for production
- Created `start-local.sh` — production start script: checks build exists (builds if missing), creates required directories, starts server on port 3000
- Updated `package.json` scripts: added `setup:full` (install+setup+build), cleaned `setup` to not include `npm install`, added `--force` to `db:reset`
- Removed `z-ai-web-dev-sdk` and `bun-types` from dependencies/devDependencies (dev-only, not needed for local deployment)
- Updated `.gitignore`: excluded dev-only files (keepalive.js, keepalive.sh, run-dev.sh, start.sh, start-server.sh, Caddyfile, examples/, download/, agent-ctx/, worklog.md, skills/)
- Verified: Prisma push/generate/seed all work with relative DB path
- Verified: Production build (`next build`) completes successfully
- Verified: App runs correctly with relative DATABASE_URL (APIs return proper data)

Stage Summary:
- Application is now fully portable and can be deployed on any machine with Node.js 18+
- Two-step local deployment: `bash setup.sh` then `bash start-local.sh`
- DATABASE_URL uses relative path so project works from any directory
- All dev-only artifacts excluded from distribution via .gitignore
