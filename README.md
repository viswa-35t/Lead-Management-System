# LeadFlow CRM — Full-Stack Lead Management System

A complete, production-ready **Lead Management System** built with **React.js (Vite)**, **Node.js**, **Express.js**, **MongoDB**, **Mongoose**, and **JWT** authentication.

Designed for sales teams and administrators to capture leads without duplicates, score leads automatically (`0–100` / `Hot`, `Warm`, `Cold`), assign and reassign leads across sales representatives, track conversion stages, and analyze performance via real-time charts and reports.

---

## Features

### 1. Lead Capture & Deduplication
- Capture customer name, email, phone number, company details, lead source, budget, interest level, engagement level, and requirements.
- Client-side and server-side field validation.
- Automatic duplicate prevention using both **email** and **normalized phone number** (blocks duplicates across different formatting styles).

### 2. Configurable Automatic Lead Scoring (`0–100`)
- Automatically calculates lead scores based on configurable criteria in `backend/src/config/scoringConfig.js`:
  - **Budget Fit** (0–30 pts)
  - **Customer Interest Level** (0–30 pts)
  - **Company Details** (0–20 pts: size, company name, industry, job title)
  - **Engagement Level** (0–20 pts)
- Categorizes every lead into **Hot** (`70–100`), **Warm** (`40–69`), or **Cold** (`0–39`).
- Includes a live score preview while capturing leads, detailed breakdown on the Lead Details page, score recalculation, and filtering by score tier or numeric range.

### 3. Lead Assignment & Team Workload
- Administrators can assign unassigned leads or reassign existing leads to active sales team members.
- Displays the assigned employee's name, department, and team workload metrics.
- Filter leads by assigned employee or unassigned status.

### 4. Conversion Tracking & Analytics
- Full pipeline workflow: `New` -> `Contacted` -> `Qualified` -> `Converted` / `Lost` (with optional lost reason).
- Follow-up notes and automatic activity audit timeline on every lead.
- Dashboard KPIs: Total Leads, New Leads, Hot Leads, Converted Leads, Lost Leads, and Conversion Rate.
- Visual Lead Status chart, Lead Source effectiveness chart, Score Tier conversion breakdown, Sales Team Performance leaderboard, Monthly trend table, and CSV export.

### 5. Role-Based Authentication & User Management
- JWT authentication with `bcryptjs` password hashing.
- Role-based access control (`admin` and `sales`).
- Protected frontend routes and Express API middleware.
- Admin-only User Management page to add team members, update roles, activate/deactivate accounts, and remove users.

---

## Project Structure

```text
lead-management-system/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js
│   │   │   └── scoringConfig.js
│   │   ├── controllers/
│   │   │   ├── analyticsController.js
│   │   │   ├── authController.js
│   │   │   ├── leadController.js
│   │   │   └── userController.js
│   │   ├── middleware/
│   │   │   ├── authMiddleware.js
│   │   │   └── errorMiddleware.js
│   │   ├── models/
│   │   │   ├── Lead.js
│   │   │   └── User.js
│   │   ├── routes/
│   │   │   ├── analyticsRoutes.js
│   │   │   ├── authRoutes.js
│   │   │   ├── leadRoutes.js
│   │   │   └── userRoutes.js
│   │   ├── seed/
│   │   │   └── seedData.js
│   │   ├── utils/
│   │   │   └── leadScoring.js
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   │   └── api.test.js
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Charts.jsx
│   │   │   ├── Layout.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   └── StatusBadge.jsx
│   │   ├── context/
│   │   │   ├── AuthContext.jsx
│   │   │   └── ToastContext.jsx
│   │   ├── pages/
│   │   │   ├── AddLeadPage.jsx
│   │   │   ├── AllLeadsPage.jsx
│   │   │   ├── DashboardPage.jsx
│   │   │   ├── LeadAssignmentPage.jsx
│   │   │   ├── LeadDetailsPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   ├── RegisterPage.jsx
│   │   │   ├── ReportsAnalyticsPage.jsx
│   │   │   └── UserManagementPage.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── styles/
│   │   │   └── index.css
│   │   ├── utils/
│   │   │   └── scoringPreview.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

---

## Prerequisites

- **Node.js** v18+ (tested on Node v24)
- **npm** v9+
- **MongoDB** (Local MongoDB Community Server running on port `27017` or a MongoDB Atlas connection URI)

---

## Setup & Installation

### 1. Configure Backend Environment

```bash
cd backend
npm install
```

Create a `.env` file in `backend/` by copying `backend/.env.example`:

```bash
cp .env.example .env
```

Update `backend/.env` with your MongoDB URI and a strong JWT secret:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/lead_management_system
JWT_SECRET=replace_with_a_long_random_secret_string
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

### 2. Configure Frontend Environment

```bash
cd ../frontend
npm install
```

Optionally copy `frontend/.env.example` to `frontend/.env`:

```bash
cp .env.example .env
```

> In local development, Vite proxies `/api` requests directly to `http://localhost:5000` (configured in `frontend/vite.config.js`).

### 3. (Optional) Seed Sample Data for Testing

To populate sample admin/sales users and sample leads for initial testing:

```bash
cd backend
npm run seed
```

Sample credentials created by the seed script:
- **Admin:** `admin@leadflowcrm.com` / `Password123!`
- **Sales Rep:** `priya@leadflowcrm.com` / `Password123!`

> Note: When starting with an empty database without seeding, the **first user who registers** through the Register page is automatically granted the `admin` role.

---

## Running the Application

Open two terminals:

**Terminal 1 — Start Backend API:**
```bash
cd backend
npm run dev
```
The API runs at `http://localhost:5000`.

**Terminal 2 — Start Frontend (Vite):**
```bash
cd frontend
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## Verification & Testing

### Backend Integration Tests
Runs all authentication, duplicate prevention, scoring, assignment, conversion, analytics, and user management tests using an isolated in-memory MongoDB instance:

```bash
cd backend
npm test
```

### Backend Syntax Check
```bash
cd backend
npm run verify
```

### Frontend Production Build
```bash
cd frontend
npm run build
```

---

## REST API Endpoints

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Health check |
| `POST` | `/api/auth/register` | Public | Register user (first user becomes Admin) |
| `POST` | `/api/auth/login` | Public | Authenticate & receive JWT |
| `GET` | `/api/auth/me` | Protected | Current user profile |
| `PUT` | `/api/auth/me` | Protected | Update own profile |
| `GET` | `/api/leads/scoring-config` | Protected | Get configurable scoring weights |
| `GET` | `/api/leads` | Protected | List leads with search, filters, sort, pagination |
| `POST` | `/api/leads` | Protected | Create lead (duplicate check + auto score) |
| `GET` | `/api/leads/:id` | Protected | Get full lead details |
| `PUT` | `/api/leads/:id` | Protected | Update lead & recalculate score |
| `DELETE` | `/api/leads/:id` | Admin | Delete lead |
| `PATCH` | `/api/leads/:id/assign` | Admin | Assign or reassign lead to sales user |
| `PATCH` | `/api/leads/:id/status` | Protected | Update conversion status (`New`..`Converted`/`Lost`) |
| `POST` | `/api/leads/:id/score` | Protected | Recalculate lead score |
| `POST` | `/api/leads/:id/notes` | Protected | Add follow-up note |
| `GET` | `/api/analytics/dashboard` | Protected | Dashboard & reports summary and charts |
| `GET` | `/api/users/team` | Protected | List active team members for filters |
| `GET` | `/api/users` | Admin | List all users with lead stats |
| `POST` | `/api/users` | Admin | Create new user |
| `PUT` | `/api/users/:id` | Admin | Update user role/status/profile |
| `DELETE` | `/api/users/:id` | Admin | Delete user & unassign their leads |
