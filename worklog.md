---
Task ID: 1
Agent: Main Agent
Task: Add Google Maps address field, generate sample images, and seed database

Work Log:
- Explored project structure and understood SPA pattern with Zustand navigation
- Updated Prisma schema to add latitude/longitude fields to Property model
- Fixed polymorphic FK constraint issue by using separate FK columns (propertyId, carId, ownerId) in Document and Media models
- Installed Leaflet + react-leaflet for interactive maps
- Created MapPicker component (search, click-to-place, geolocation, coordinates display)
- Created MapView component for read-only map display in property detail view
- Updated properties-page.tsx to include MapPicker in form and MapView in detail
- Updated properties API route to accept lat/lng
- Generated 13 property images (apartments, villas, houses, land, office, shop, commercial)
- Generated 7 car images (Toyota, Hyundai, Kia, BMW, Mercedes, Nissan, Mitsubishi)
- Generated 5 portrait/ID photos
- Created comprehensive seed script with:
  - 50 properties across 12 Syrian cities with GPS coordinates
  - 15 owners with ID photo documents
  - 30 customers with ID photo documents
  - 25 cars (25 different models)
  - 300 property media items (5 photos + 1 video per property)
  - 100 car media items (4 photos per car)
  - 45 document records (15 owner IDs + 30 customer IDs)
  - 15 rental contracts with payments
  - 20 accounting transactions
  - 2 backup schedules
- Updated API routes for new schema (media, documents, contracts)
- Updated TypeScript types with latitude/longitude
- Fixed lint errors (removed require import, fixed async useEffect)
- Verified dev server loads successfully with 200 status

Stage Summary:
- Google Maps (OpenStreetMap/Leaflet) integrated for property address picking
- Database fully seeded with realistic Syrian real estate and car data
- All media properly linked via FK columns
- Lint passes with 0 errors
- App loads successfully at GET / 200
