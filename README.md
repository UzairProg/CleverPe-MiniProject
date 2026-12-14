
# CleverPe Admin Dashboard

Admin dashboard for a payments/checkout platform to manage **merchants**, **customers**, and **orders**, monitor **real-time IST analytics**, inspect **audit logs**, and export **Excel settlement reports**.

---

## Tech Stack

- **Backend (`server/`)**: Node.js 20 (ESM), Express, MongoDB + Mongoose, Zod, JWT (`httpOnly` refresh cookies + short-lived access tokens), bcrypt, Day.js (`Asia/Kolkata`), ExcelJS, Vitest
- **Frontend (`client/`)**: React 19, Vite, CSS, React Router, Recharts, Axios, Lucide React
- **Docs (`docs/`)**: API documentation, architecture notes, Postman collection

---

## Monorepo Structure

```text
CleverPe_MiniProject/
├── client/                 # React 19 + Vite 
│   ├── public/
│   └── src/
│       ├── api/            # Axios client & feature API modules
│       ├── components/     # common/, layout/, ui/
│       ├── context/        # AuthContext, DateRangeContext
│       ├── hooks/          # useAuth hook
│       ├── lib/            # Formatters (INR, IST) & utilities
│       ├── pages/          # Route pages
│       └── routes/         # React Router configuration
├── server/                 # Node 20 + Express + Mongoose (ESM)
│   ├── src/
│   │   ├── config/         # Zod-validated env, MongoDB, CORS
│   │   ├── models/         # Mongoose schemas & indexes
│   │   ├── controllers/    # Thin HTTP handlers
│   │   ├── routes/         # Express routers (/api/*)
│   │   ├── services/       # Business logic, aggregations, ExcelJS
│   │   ├── middlewares/    # Auth, Zod validation, rate-limit, errors
│   │   ├── validators/     # Request schemas
│   │   ├── seed/           # Deterministic en_IN faker seeder
│   │   └── utils/          # ApiError, ApiResponse, IST dates, paise/INR
│   └── tests/              # Unit tests (Vitest)
└── docs/                   # API.md, ARCHITECTURE.md, Postman collection
```

---

## Architecture

```mermaid
flowchart LR
    Client["React SPA (Vite + TanStack Query)"] -->|Axios + Bearer JWT + Cookies| API["Express API (/api/*)"]
    API --> Auth["Auth & Rate Limiter"]
    API --> Validate["Zod Validation Middleware"]
    Validate --> Controllers["Thin Controllers"]
    Controllers --> Services["Services & Aggregations"]
    Services --> Mongo[("MongoDB Atlas")]
    Services --> Excel["ExcelJS Report Stream"]
```

---

## Getting Started

### Prerequisites
- Node.js `>= 20`
- MongoDB (local or MongoDB Atlas)

### 1. Backend Setup

```bash
cd server
cp .env.example .env
npm install
npm run dev
```

Verify the server is running:
```bash
curl http://localhost:5000/api/health
```
### 2. Frontend Setup

```bash
cd client
cp .env.example .env
npm install
npm run dev
```

### 2. Environment Variables (`server/.env`)

| Variable | Description | Example |
|---|---|---|
| `NODE_ENV` | Runtime environment | `development` |
| `PORT` | HTTP server port | `5000` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/cleverpe_admin` |
| `CLIENT_URL` | Allowed CORS origin | `http://localhost:5173` |
| `JWT_ACCESS_SECRET` | Secret for 15m access tokens | `change_me_access_secret...` |
| `JWT_REFRESH_SECRET` | Secret for 7d refresh cookies | `change_me_refresh_secret...` |
| `JWT_ACCESS_EXPIRES_IN` | Access token TTL | `15m` |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token TTL | `7d` |

### 3. Seed Database *(Phase 4)*

```bash
cd server
npm run seed
```

### Demo Credentials *(Phase 3/4)*
- **Email**: `admin@teama.dev`
- **Password**: `Admin@123`

---

## API Overview

All responses follow a consistent envelope:
- **Success**: `{ "success": true, "data": ..., "meta?": { "page", "limit", "total", "totalPages" } }`
- **Error**: `{ "success": false, "error": { "code": "...", "message": "...", "details?": ... } }`

| Group | Base Path | Notes |
|---|---|---|
| Health | `/api/health` | Server & DB status (IST timestamp) |
| Auth | `/api/auth` | Login, refresh token rotation, logout, `/me` |
| Dashboard | `/api/dashboard` | Summary, time-series, top merchants, breakdowns (`today \| week \| month` in IST) |
| Merchants | `/api/merchants` | CRUD, status updates, search & filters |
| Customers | `/api/customers` | List, details with order history, update/delete |
| Orders | `/api/orders` | List, details, status/item updates, delete |
| Search | `/api/search` | Global `⌘K` search (top 5 per entity) |
| Reports | `/api/reports/settlement` | `.xlsx` download with live Excel formulas |
| Audit Logs | `/api/audit-logs` | Paginated admin write-action trail |

---

## Core Conventions
- **Currency**: Stored as integer **paise** in MongoDB; formatted as **INR (`₹`)** at API/UI edges.
- **Timezone**: All date ranges (`today`, `week` starting Monday, `month`) are computed in **Asia/Kolkata (IST)**.
- **Linting & Formatting**: `npm run lint` and `npm run format` in `server/`.
