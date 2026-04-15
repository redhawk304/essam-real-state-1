#!/bin/bash
# =============================================================================
# مكتب عصام - Start Script (Production)
# لبدء تشغيل التطبيق على السيرفر المحلي
# Run this script to start the application locally
# =============================================================================

set -e

cd "$(dirname "$0")"

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m'

# Detect package manager
if command -v bun &> /dev/null; then
    PKG_MANAGER="bun"
elif command -v npm &> /dev/null; then
    PKG_MANAGER="npm"
else
    echo -e "${RED}Error: No package manager found (npm or bun)${NC}"
    exit 1
fi

# Check if build exists
if [ ! -d .next ]; then
    echo -e "${YELLOW}No build found. Building now...${NC}"
    if [ "$PKG_MANAGER" = "bun" ]; then
        bun run build
    else
        npm run build
    fi
    echo ""
fi

# Ensure directories exist
mkdir -p db
mkdir -p public/uploads/properties
mkdir -p public/uploads/cars
mkdir -p public/uploads/ids
mkdir -p public/uploads/logo
mkdir -p public/uploads/backups
mkdir -p public/uploads/documents/properties
mkdir -p public/uploads/documents/cars

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}  مكتب عصام - Essam Office${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""
echo -e "${GREEN}Starting server on http://localhost:3000${NC}"
echo -e "${YELLOW}Press Ctrl+C to stop${NC}"
echo ""

# Start the server
if [ "$PKG_MANAGER" = "bun" ]; then
    exec bun run start
else
    exec npx next start -p 3000
fi
