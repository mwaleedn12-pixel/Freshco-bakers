# Freshco Bakers — Digital Management Platform (WebTech + MongoDB Edition)

Full-stack bakery e-commerce, custom cake studio, admin Kanban operations, and POS counter billing platform rebuilt strictly with **HTML, CSS, JavaScript, EJS, Node.js, Express.js, React, Tailwind CSS, and MongoDB (Mongoose)**.

---

## Tech Stack
- **Backend:** Node.js, Express.js, EJS (Developer Control Hub `/dashboard` & API Reference `/docs`), Mongoose (MongoDB), JWT, bcryptjs, Helmet, Rate Limiting, Multer
- **Frontend:** React 18, Vite, Tailwind CSS, FontAwesome, 3D Perspective Tilt Cards
- **Database:** MongoDB (MongoDB Atlas cloud, Local MongoDB, or built-in `USE_IN_MEMORY_DB=true` for instant local testing)

---

## Quick Start (You & Your Remote Partner)

### 1. Clone & Switch to the `webtech` Branch
```bash
git clone https://github.com/mwaleedn12-pixel/Freshco-bakers.git
cd Freshco-bakers
git checkout webtech
```

### 2. Install Dependencies
```bash
npm install
npm run install:all
```

### 3. Configure Environment Variables (`backend/.env`)
Copy `backend/.env.example` to `backend/.env`:
```bash
cp backend/.env.example backend/.env
```
Edit `backend/.env`:
- **For Team / Remote Partner (Recommended — Shared MongoDB Atlas):**
  ```env
  MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/freshco_bakers?retryWrites=true&w=majority
  USE_IN_MEMORY_DB=false
  ```
- **For Local MongoDB:**
  ```env
  MONGODB_URI=mongodb://127.0.0.1:27017/freshco_bakers
  USE_IN_MEMORY_DB=false
  ```
- **For Zero-Config Instant Demo (No MongoDB installed):**
  ```env
  USE_IN_MEMORY_DB=true
  ```

### 4. Run the Application
Run both Backend (`http://localhost:8000`) and Frontend (`http://localhost:5173`) together:
```bash
npm run dev
```
- **Customer / Admin / POS App:** `http://localhost:5173`
- **EJS Backend Control Hub:** `http://localhost:8000/dashboard`
- **EJS API Reference:** `http://localhost:8000/docs`

### 5. Run Automated Tests
```bash
npm test
```

---

## Demo Accounts (Password: `password123`)
| Role | Email | Access |
|------|-------|--------|
| **Owner** | `owner@freshco.com` | Full Admin Dashboard |
| **Admin** | `admin@freshco.com` | Full Admin Dashboard |
| **Cashier** | `cashier@freshco.com` | POS Counter Terminal |
| **Customer** | `sara@gmail.com` | Storefront, Custom Cakes, Wishlist, Orders |
