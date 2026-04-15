#!/bin/bash
# =============================================================================
# مكتب عصام - Setup Script
# تشغيل هذا السكريبت مرة واحدة فقط عند التنصيب الأول
# Run this script once for first-time setup
# =============================================================================

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}  مكتب عصام - Essam Office${NC}"
echo -e "${BLUE}  Real Estate & Car Management${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# Change to script directory
cd "$(dirname "$0")"
PROJECT_DIR="$(pwd)"
echo -e "${GREEN}📁 Project directory: ${PROJECT_DIR}${NC}"
echo ""

# ─── 1. Check prerequisites ────────────────────────────────────────────────
echo -e "${YELLOW}[1/6] Checking prerequisites...${NC}"

# Check Node.js (need 18+)
if command -v node &> /dev/null; then
    NODE_VERSION=$(node -v | sed 's/v//' | cut -d. -f1)
    if [ "$NODE_VERSION" -lt 18 ]; then
        echo -e "${RED}❌ Node.js 18+ is required. Current version: $(node -v)${NC}"
        echo -e "${YELLOW}   Download from: https://nodejs.org/${NC}"
        exit 1
    fi
    echo -e "${GREEN}   ✅ Node.js $(node -v)${NC}"
else
    echo -e "${RED}❌ Node.js is not installed${NC}"
    echo -e "${YELLOW}   Download from: https://nodejs.org/${NC}"
    exit 1
fi

# Check if npm or bun is available
if command -v bun &> /dev/null; then
    PKG_MANAGER="bun"
    echo -e "${GREEN}   ✅ bun $(bun -v)${NC}"
elif command -v npm &> /dev/null; then
    PKG_MANAGER="npm"
    echo -e "${GREEN}   ✅ npm $(npm -v)${NC}"
else
    echo -e "${RED}❌ No package manager found (npm or bun)${NC}"
    exit 1
fi

echo ""

# ─── 2. Create .env from example ───────────────────────────────────────────
echo -e "${YELLOW}[2/6] Setting up environment...${NC}"

if [ ! -f .env ]; then
    if [ -f .env.example ]; then
        cp .env.example .env
        echo -e "${GREEN}   ✅ Created .env from .env.example${NC}"
    else
        echo 'DATABASE_URL="file:../db/custom.db"' > .env
        echo -e "${GREEN}   ✅ Created .env with defaults${NC}"
    fi
else
    echo -e "${GREEN}   ✅ .env already exists${NC}"
fi

# Create db directory
mkdir -p db
echo -e "${GREEN}   ✅ Database directory ready${NC}"

# Create uploads directories
mkdir -p public/uploads/properties
mkdir -p public/uploads/cars
mkdir -p public/uploads/ids
mkdir -p public/uploads/logo
mkdir -p public/uploads/backups
mkdir -p public/uploads/documents/properties
mkdir -p public/uploads/documents/cars
echo -e "${GREEN}   ✅ Upload directories ready${NC}"

echo ""

# ─── 3. Install dependencies ───────────────────────────────────────────────
echo -e "${YELLOW}[3/6] Installing dependencies...${NC}"

if [ "$PKG_MANAGER" = "bun" ]; then
    bun install
else
    npm install
fi

echo -e "${GREEN}   ✅ Dependencies installed${NC}"
echo ""

# ─── 4. Setup database ─────────────────────────────────────────────────────
echo -e "${YELLOW}[4/6] Setting up database...${NC}"

if [ "$PKG_MANAGER" = "bun" ]; then
    bunx prisma db push
    bunx prisma generate
else
    npx prisma db push
    npx prisma generate
fi

echo -e "${GREEN}   ✅ Database ready${NC}"
echo ""

# ─── 5. Seed database with sample data ─────────────────────────────────────
echo -e "${YELLOW}[5/6] Loading sample data...${NC}"

if [ "$PKG_MANAGER" = "bun" ]; then
    bunx prisma db seed
else
    npx prisma db seed
fi

echo -e "${GREEN}   ✅ Sample data loaded${NC}"
echo ""

# ─── 6. Build for production ───────────────────────────────────────────────
echo -e "${YELLOW}[6/6] Building for production...${NC}"

if [ "$PKG_MANAGER" = "bun" ]; then
    bun run build
else
    npm run build
fi

echo -e "${GREEN}   ✅ Build complete${NC}"
echo ""

# ─── Done ──────────────────────────────────────────────────────────────────
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}  ✅ Setup completed successfully!${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo -e "${BLUE}To start the application:${NC}"
echo -e "  ${GREEN}./start-local.sh${NC}"
echo ""
echo -e "${BLUE}Then open in your browser:${NC}"
echo -e "  ${GREEN}http://localhost:3000${NC}"
echo ""
