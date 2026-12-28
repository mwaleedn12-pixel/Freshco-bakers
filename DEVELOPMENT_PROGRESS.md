# Freshco Bakers — WebTech Rebuild Progress & Context Log

**Branch:** `webtech` (branched from `main` at `https://github.com/mwaleedn12-pixel/Freshco-bakers.git`)
**Target Stack:** HTML, CSS, JavaScript, EJS, Node.js, Express.js, React, Tailwind CSS / Bootstrap, MongoDB (Mongoose)
**Constraint:** Strictly NO Python and NO Flutter. Preserve 100% of existing UI, features, and functionalities.

---

## Chat Context & Requirements
1. Connect project to `https://github.com/mwaleedn12-pixel/Freshco-bakers.git`, pull latest `main`, create and work exclusively on branch `webtech`.
2. Maintain this markdown file (`DEVELOPMENT_PROGRESS.md`) after every major change to track context and progress.
3. Analyze the entire existing FastAPI + PostgreSQL (Neon) + Flutter/Web codebase.
4. Remove the old Python/Flutter/Neon stack and rebuild the entire platform using:
   - **Backend:** Node.js + Express.js + EJS (server-rendered Developer Hub / Portal & API docs/views) + MongoDB (Mongoose)
   - **Frontend:** React + Tailwind CSS (preserving the exact artisanal bakery dark-gold/warm-cream 3D tilt UI, Customer Storefront, Admin Dashboard, and POS Counter Terminal)
5. Test all backend APIs, database operations, and frontend flows thoroughly.
6. Push all changes only to the `webtech` branch.
7. Provide detailed step-by-step setup & run instructions for both local and remote partner workflows.

---

## Development Log

### [2026-12-09] Phase 1: Git Setup & Codebase Analysis
- Initialized Git repository, connected remote `origin` (`https://github.com/mwaleedn12-pixel/Freshco-bakers.git`).
- Pulled `main` cleanly and created branch `webtech`.
- Created `DEVELOPMENT_PROGRESS.md`.
- Dispatched codebase analysis for existing backend models, API endpoints, seed data, developer portal, and frontend UI.

### [2026-12-09] Phase 2: Architecture Design & Old Stack Removal
- Completed full analysis of all 22+ database models, 20+ API modules, seed data, Developer Portal (`/dashboard`), and Customer/Admin/POS frontend UI.
- Designed the replacement stack:
  - **Backend:** Node.js + Express.js + Mongoose (MongoDB) + EJS (`/dashboard`, `/docs`)
  - **Frontend:** React + Vite + Tailwind CSS
- Removed old Python/FastAPI (`backend/`), Flutter/Dart (`frontend/`), Neon (`neon.ts`), Nginx, n8n, and Docker/Postgres configs.
- Next: Scaffold `package.json` files and build the MongoDB/Mongoose backend.

### [2026-12-09] Phase 3: Node.js + Express + EJS + MongoDB Backend
- Built 20+ Mongoose models with auto-incrementing numeric `id` via `Counter` for 100% API compatibility.
- Built all 22 `/api/v1/*` route modules (Auth, Categories, Products, Cart, Addresses, Orders, Branches, Inventory, Notifications, Coupons, Custom Cakes, Reviews, Staff, Customers, Settings, Payments, Analytics, POS, Expenses, Audit Logs, Wishlist, Health, System).
- Built EJS Developer Control Hub (`/dashboard`, `/portal`) and API Reference (`/docs`, `/api/v1/docs`).
- Created `seedService.js` with exact demo accounts, branches, categories, products, coupons, settings, sample orders, custom cakes, reviews, and expenses.
- Created `backend/tests/api.test.js` integration test suite.

### [2026-12-09] Phase 4: React + Tailwind CSS Frontend
- Built React + Vite + Tailwind CSS storefront, Admin Dashboard, and POS Counter Terminal preserving all original design tokens, 3D tilt cards, modals, 6-column Kanban board, and 58/80mm thermal receipt printing.

### [2026-12-09] Phase 5: Testing, Bug Fixes & Documentation
- Fixed Mongoose auto-increment `id` handling in `seedService.js` (`ensureDefaultSettings`) and `settings.js`, and fixed POS order number sequence collision in `pos.js`.
- Verified **6/6** backend API + MongoDB integration tests passing (`npm --prefix backend test`).
- Verified **52/52** React + Tailwind modules building cleanly (`npm --prefix frontend run build`).
- Updated `README.md` with full local and remote partner setup instructions.
- Next: Commit and push all changes exclusively to the `webtech` branch.

### [2026-12-10] Phase 6: Refinement & Feature Adjustments
- **Backend:** Updated `seedService.js` (Cashier name `'Cashier'`, single branch `'H324+QHM, Adiyala Rd, Ali Town Rawalpindi'`, removed `sale_price` discounts, removed tax), `orders.js` (10-digit unique order numbers, zero tax, fixed `price`, auto `PAID` status when `ONLINE` order is `CONFIRMED`), and `pos.js` (10-digit order numbers, zero tax, fixed `price`).
- **Customer Frontend:** Updated `ProductCard.jsx`, `ProductDetailsModal.jsx`, `CatalogView.jsx`, `CustomerHome.jsx`, `OrdersView.jsx`, `WishlistModal.jsx`, `CartModal.jsx`, and `Footer.jsx` per all UI, validation, and single-branch requirements.
- **Admin & POS Frontend:** Updated `AdminOverview.jsx` (removed Low Stock Alerts), `ProductFormModal.jsx` & `AdminProducts.jsx` (removed Category & Sale Price), `PosView.jsx` (removed Tax & Sale Price), `ReceiptModal.jsx` (removed Tax & updated address to `H324+QHM, Adiyala Rd, Ali Town Rawalpindi`), and `AppContext.jsx`.
- **Verification:** `npm --prefix backend test` passed **6/6** integration tests; `npm --prefix frontend run build` built **52** modules cleanly. Changes kept local (not pushed).

### [2026-12-10] Phase 7: Auth, Cashier Name & Cart Pre-fill Fixes
- Removed Quick Demo Accounts box from `AuthModal.jsx`.
- Added automatic DB sync in `backend/server.js` to rename `Ali Cashier` to `Cashier` on startup.
- Updated `CartModal.jsx` so guest users always start with blank fields, while registered customers auto-fill `WhatsApp/Phone` and `Delivery Address` (editable) from their previous order.
- Updated `AppContext.jsx` to refresh catalog data when switching to `home` or `catalog` tabs.

### [2026-12-10] Phase 8: Hero Badge, Kanban END Label & Pickup Statuses
- Removed `in Lahore` from the hero badge in `CustomerHome.jsx`.
- Renamed `END (Out For Delivery)` to `END` in `AdminKanban.jsx`.
- Updated `OrdersView.jsx` so `PICKUP` orders display `READY FOR PICKUP` (when `OUT_FOR_DELIVERY`) and `PICKED UP` (when `DELIVERED`/`PICKED_UP`).

### [2026-12-24] Phase 9: Custom Cake Builder Rebuild, Admin Cake Requests Tab & Fresh Landing Behavior
- **Always Land on Guest Home (`AppContext.jsx`, `AuthModal.jsx`):** Stopped persisting auth token, active role, and active tab in `localStorage`, and cleared them on startup so running the app or duplicating a browser tab always opens the non-registered customer Home page.
- **Custom Cake Backend (`CustomCakeRequest.js`, `customCakes.js`):** Added local Pakistani PKR pricing calculator (flavor, weight/tiers, frosting, rush deadline), receipt upload/download, personal info & delivery fee fields, Kanban status workflow, cancel-only-before-CONFIRMED guard, and automatic creation/sync of a linked `Order` (with unique 10-digit order number) on confirmation so customers can track it in Track Order and completed cake orders appear in Orders Board → `DELIVERED / PICKED UP`.
- **Custom Cake 3-Column UI (`CustomCakeView.jsx`):** Rebuilt into 3 sections (Cake Architect with live Cake Price, Personal Info & Order Summary without Special Instructions/Promo Code with `Submit Cake Request` button, and Your Requests with cancel-before-confirmed).
- **Admin Cake Requests Tab (`AdminCakeRequests.jsx`, `Header.jsx`, `App.jsx`):** Added 5-column Kanban board (no `DELIVERED / PICKED UP` column; cancel only in `PENDING`; completing moves the order to Orders Board).
- **JWT Authentication Verified:** Confirmed already implemented in `backend/src/middleware/auth.js` (`jsonwebtoken` sign/verify, Bearer token, RBAC) and `frontend/src/api/client.js`.

### [2026-12-28] Phase 10: Custom Cakes Polish, Orders Board Layout, POS Scroll & Demo Code Removal
- **Custom Cakes (`CustomCakeView.jsx`):** Removed `"Live pricing based on Pakistani bakery rates."`, removed `Theme / Color Palette`, removed `Cake Price` box from Step 1, matched `Cake Message / Inscription` height to other inputs with internal scroll, and aligned all 3 columns to equal height with scrollable `Your Requests`.
- **Track Order (`OrdersView.jsx`):** Removed `1234567890` placeholder.
- **Admin Dashboard (`analytics.js`, `AdminKanban.jsx`):** Excluded custom cake orders from `Top Selling Products`, and laid out all 6 Orders Board columns in a responsive grid without horizontal scrolling (vertical scroll only when overflowing).
- **Cashier POS (`PosView.jsx`):** Added conditional vertical scroll on Quick Menu items when overflowing.
- **Demo Seed Code Removed Safely:** Removed `seedService.js`, `seed.js`, `POST /api/v1/system/seed`, and demo credentials/buttons from `dashboard.ejs`. Kept `ensureDefaultSettings()` inside `settings.js`. Did NOT touch any cloud MongoDB data.

### [2026-12-28] Phase 11: Dark/Light Theme, Reload Persistence, POS Layout & Custom Cake Free Delivery
- **Theme Toggle (`index.css`, `Header.jsx`, `AppContext.jsx`):** Added warm artisanal gradient light background, full dark espresso bakery theme, and light/dark toggle button left of the Profile/Sign In button across all dashboards (persisted in `localStorage`).
- **Reload vs New/Duplicate Tab (`AppContext.jsx`, `AuthModal.jsx`):** Stored `token`, `currentRole`, and `currentTab` in `sessionStorage` and checked `performance.getEntriesByType('navigation')[0]?.type === 'reload'` so refreshing stays on the current page while opening/duplicating a tab starts on the guest Home page.
- **Cashier POS (`App.jsx`, `PosView.jsx`):** Locked POS shell to `h-screen overflow-hidden` so there is no page vertical scrollbar; Quick Menu grid has its own scrollbar only when overflowing.
- **Custom Cakes (`CustomCakeView.jsx`, `customCakes.js`):** Expanded `Cake Message / Inscription` to fill remaining space in Step 1 with overflow-only scrollbar, and set delivery fee to always be `FREE` (`0`).

### [2026-12-28] Phase 12: Admin Order & Custom Cake Details Modal
- Added `Details` button and modal dialog on order cards in both `AdminKanban.jsx` and `AdminCakeRequests.jsx` showing all customer-entered order details.
- Hidden both `Details` and `Download Receipt` when orders are in the `DELIVERED / PICKED UP` column.
