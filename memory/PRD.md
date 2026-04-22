# Open Food Clone - Product Requirements

## Overview
A React Expo mobile app cloning Open Food Facts — lets users scan food barcodes, search products, and view transparent nutrition/environmental data.

## Stack
- **Frontend**: Expo Router (SDK 54), React Native, expo-camera for barcode scanning, AsyncStorage
- **Backend**: FastAPI + MongoDB (caching, favorites, history, user contributions)
- **Data source**: Open Food Facts public API (`world.openfoodfacts.org` + `search.openfoodfacts.org`)

## Core Features
1. **Home** — Hero CTA + featured curated products (cached 1h)
2. **Search** — Query Open Food Facts via search-a-licious
3. **Scan** — Camera barcode scanner (EAN-13, UPC, Code-128, QR); manual entry + sample barcodes as fallback
4. **Product detail** — Nutri-Score (A–E), NOVA group (1–4), Eco-Score, ingredients, allergens, per-100g nutrition facts, categories, labels, packaging
5. **Favorites** — Save products (device-scoped via AsyncStorage device_id)
6. **History** — Auto-recorded on product view; clearable
7. **Contribute** — Add missing products (name, brand, quantity, ingredients, categories)

## Key API Endpoints
- `GET /api/products/barcode/{barcode}` — Product detail (serves user-contributed first, then OFF)
- `GET /api/products/search?q=...`
- `GET /api/products/featured`
- `GET/POST/DELETE /api/favorites/...`
- `GET/POST/DELETE /api/history/...`
- `POST /api/contribute`

## Design
Light organic/earthy theme — primary `#2D5A27`, bg `#F9F8F6`. Nutri-Score uses official OFF color palette.

## No Auth
Device-scoped data via locally generated `device_id` in AsyncStorage.
