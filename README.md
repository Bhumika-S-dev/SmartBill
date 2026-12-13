# SmartBill Pro – Shopping Bill Generator & Retail POS System

> A commercial-grade full-stack retail billing, GST invoicing, and inventory management system built with **React + Vite + Tailwind CSS**, **Java 21 + Spring Boot 3.3.5**, and **MongoDB 7.0**.

---

## Quick Start (Windows 11)

> **All runtime tools (MongoDB, Node.js, Maven) are bundled under `tools/`** — only JDK 21+ is required on the system.

### One-Click Launch

```bat
START-SMARTBILL.bat
```

Open your browser at **http://localhost:5173**

### Stop All Services

```bat
STOP-SMARTBILL.bat
```

---

## Default Login Credentials & Account Creation

| Role    | Email                   | Password    | Access Scope                                      |
|---------|-------------------------|-------------|---------------------------------------------------|
| Admin   | `admin@smartbill.com`   | `admin123`  | Full access, staff management, profit audit, settings |
| Cashier | `cashier@smartbill.com` | `cashier123`| POS billing, product/customer search, invoice print |

- **Create New Account (Sign Up):** Click the **Create Account** tab on `/login` (`POST /api/auth/register`) to register a new Cashier account with instant JWT sign-in.
- **Staff & Admin Provisioning:** Administrators can create both `ADMIN` and `CASHIER` accounts or activate/deactivate staff in **Settings**.

---

## MongoDB Compass Connection Setup

1. Ensure MongoDB is running (`run-mongo.bat` or `START-SMARTBILL.bat`).
2. Open **MongoDB Compass**:
   - The saved connection **"SmartBill Pro (smartbill_db)"** (`mongodb://localhost:27017/smartbill_db`) is pre-registered in Compass Connections.
   - Alternatively, click **New Connection**, enter `mongodb://localhost:27017/smartbill_db`, or import `smartbill-compass-connection.json` via **Connections → Import**.
3. Inspect the **`smartbill_db`** database collections:
   - `users`, `products`, `categories`, `customers`, `bills`, `inventory_movements`, `settings`

---

## Project Structure

```
SmartBill/
├── START-SMARTBILL.bat               # One-click full-stack launcher
├── STOP-SMARTBILL.bat                # Stop MongoDB, Backend, and Frontend
├── run-mongo.bat                     # Start MongoDB on port 27017
├── run-backend.bat                   # Start Spring Boot backend on port 8080
├── run-frontend.bat                  # Start Vite dev server on port 5173
├── .env.example                      # Environment variable template
├── smartbill-compass-connection.json # Importable MongoDB Compass connection
│
├── smartbill-frontend/               # React 18 + Vite + Tailwind CSS
│   ├── public/images/products/       # Local studio product SVG illustrations
│   └── src/
│       ├── components/
│       │   ├── billing/              # PaymentModal (Cash/UPI/Card + change calc)
│       │   ├── common/               # Modal, ConfirmDialog, Pagination, ProductImage, Badge
│       │   ├── invoice/              # A4Invoice, ThermalReceipt, InvoiceModal
│       │   └── layout/               # Sidebar, Navbar (with Low-Stock Bell), Layout
│       ├── context/                  # AuthContext, ThemeContext, ToastContext
│       ├── pages/                    # Login, Dashboard, NewBill, Products, Categories,
│       │                             # Customers, Inventory, BillHistory, Reports, Settings
│       └── services/api.js           # Axios client + JWT interceptors + PDF blob download
│
└── smartbill-backend/                # Java 21 + Spring Boot 3.3.5 + MongoDB
    ├── pom.xml
    └── src/main/
        ├── resources/
        │   ├── application.properties
        │   └── seed-products.json    # 182 curated products (26 per category x 7 categories)
        └── java/com/smartbill/
            ├── config/               # SecurityConfig, DataSeeder
            ├── controller/           # REST API controllers (/api/*)
            ├── dto/                  # Validated request/response DTOs
            ├── exception/            # GlobalExceptionHandler (400/401/403/404/500)
            ├── model/                # MongoDB @Document entities
            ├── repository/           # Spring Data MongoDB repositories
            ├── security/             # JwtTokenProvider, JwtAuthenticationFilter, UserPrincipal
            └── service/              # Business logic, atomic stock deduction, PDFBox invoices
```

---

## Key Features

- **Authentication & RBAC:** JWT + BCrypt authentication, `Sign In` + `Create Account` tabs, Remember Me persistence, Admin vs Cashier role enforcement at both HTTP filter & method levels.
- **POS Billing Terminal:** Two-column POS layout, Enter-to-add product code scanning, category pills with counts, In-Stock filter, Hold/Resume draft bills, Quick-Add Customer modal, per-item & bill-level discounts, intra-state (`CGST + SGST`) and inter-state (`IGST`) GST breakdown, and idempotency protection against duplicate billing.
- **Server-Verified Billing & Atomic Inventory:** Backend independently recalculates all prices, discounts, and GST using `BigDecimal`, aggregates duplicate line quantities before validating stock, performs atomic conditional `MongoTemplate.findAndModify` stock deductions with rollback compensation, and logs `SALE` / `RESTOCK` / `ADJUSTMENT` records in `inventory_movements`.
- **Dual Invoice Formats:** Formal **A4 Tax Invoice** downloadable as an authenticated server-generated **Apache PDFBox PDF**, plus printable **80mm Thermal POS Receipt**.
- **Rich Seed Catalog:** 7 categories (`Grocery`, `Electronics`, `Clothing`, `Stationery`, `Personal Care`, `Food and Beverages`, `Others`) pre-seeded with **26 products per category (182 items)** and product images.
- **Analytics & Profit Estimation:** Theme-aware Recharts charts (Daily Sales Bar, Revenue Timeline, Category Share Pie, Payment Method Breakdown), date range presets (`Today`, `Yesterday`, `7 Days`, `30 Days`, `This Month`, `Custom Range`), CSV export, and Admin-only Estimated Gross Profit (`Net Revenue Excl. GST − COGS`).
- **Premium Monochrome UI + Full Dark Mode:** Persisted Light/Dark mode, custom toast notifications, confirmation dialogs, pagination, and responsive layout.

---

## REST API Reference

Base URL: `http://localhost:8080/api`

| Module     | Endpoints |
|------------|-----------|
| Auth       | `POST /auth/login`, `POST /auth/register`, `GET /auth/me`, `POST /auth/change-password`, `GET/POST /auth/users`, `PATCH /auth/users/{id}/status` |
| Products   | `GET /products`, `GET /products/{id}`, `GET /products/code/{code}`, `GET /products/low-stock`, `POST /products`, `PUT /products/{id}`, `DELETE /products/{id}` (Admin) |
| Categories | `GET /categories`, `POST /categories`, `PUT /categories/{id}`, `DELETE /categories/{id}` (Admin) |
| Customers  | `GET /customers`, `GET /customers/{id}`, `GET /customers/{id}/bills`, `POST /customers`, `PUT /customers/{id}`, `DELETE /customers/{id}` (Admin) |
| Billing    | `POST /bills`, `GET /bills`, `GET /bills/{id}`, `GET /bills/invoice/{invoiceNumber}`, `GET /bills/invoice/{invoiceNumber}/pdf` |
| Inventory  | `GET /inventory`, `GET /inventory/low-stock`, `POST /inventory/stock-in`, `GET /inventory/movements`, `GET /inventory/movements/product/{productId}` |
| Reports    | `GET /reports/dashboard`, `GET /reports/daily`, `GET /reports/categories`, `GET /reports/payment-methods`, `GET /reports/top-products`, `GET /reports/profit` (Admin) |
| Settings   | `GET /settings/public`, `GET /settings`, `PUT /settings` (Admin) |

---

## Building From Source

### Backend
```bat
cd smartbill-backend
mvn clean package -DskipTests
```

### Frontend
```bat
cd smartbill-frontend
npm install
npm run build
```
