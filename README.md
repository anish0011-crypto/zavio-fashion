# ZAVIO FASHION — Luxury Garments MERN Stack E-Commerce

A full-stack, mobile-responsive luxury garments storefront built with **MongoDB, Express, React (Vite + Tailwind CSS), and Node.js**.

## Features

- **Editorial Luxury UI**: Warm alabaster (`#FAF8F5`), deep obsidian (`#141414`), and champagne gold (`#B8925A`) design system with `Cormorant Garamond` + `Plus Jakarta Sans` typography.
- **Full Mobile Responsiveness**: Slide-over navigation drawer, mobile filter sheet, swipeable garment galleries, and responsive 2-to-4 column storefront grids.
- **Complete MongoDB + Mongoose Backend**:
  - `User`, `Product`, `Order`, and `Subscriber` schemas.
  - JWT Authentication (`register`, `login`, `profile`, `wishlist`).
  - Garment catalog with search, category, size, price range, sorting, and client reviews.
  - Server-validated checkout with promo codes (`ZAVIO10`, `WELCOME15`), stock updates, and order tracking.
  - **Atelier Admin Dashboard** (`/admin`) to publish/delete garments and update order statuses.
- **Seamless MongoDB Support**: Connects directly to `MONGO_URI` (MongoDB Atlas or local `mongod`) and includes an optional automatic in-memory MongoDB fallback in development (`ENABLE_MEMORY_DB_FALLBACK=true`) so you can preview immediately.

## Getting Started

1. **Install dependencies** (already installed if built with setup):
   ```bash
   npm install
   npm install --prefix server
   npm install --prefix client
   ```

2. **Configure MongoDB** in `server/.env`:
   ```env
   MONGO_URI=mongodb://127.0.0.1:27017/zavio_fashion
   # Or use your MongoDB Atlas SRV connection string
   ```

3. **Run in Development** (starts Express API on `:5000` and Vite client on `:5173`):
   ```bash
   npm run dev
   ```

4. **Demo Accounts** (auto-seeded on startup):
   - **Customer**: `arya@zaviofashion.com` / `Customer@123`
   - **Atelier Admin**: `admin@zaviofashion.com` / `Admin@123`
