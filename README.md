# DeptPulse — Student Records Portal (Demo Mode)

A responsive, completely standalone React + Vite student-records web application deployed on Vercel. All student CRUD records, demo accounts, sessions, and contact-form submissions are persisted locally in the browser using `localStorage` — **no backend server or database is required** for the live site.

> **Demo Mode Notice:** Data is stored locally in this browser (`localStorage`). It is **not** stored in MongoDB, contact messages are **not** emailed to an inbox, and login/registration simulate a demo session rather than production server-side authentication.

## Live Deployment

- **Frontend (Vercel Production):** https://deptpulse-student-portal.vercel.app

## Features

- **Student Records Dashboard**
  - Summary KPI cards: Total Students, Active Students, Average Marks, and Storage Mode (`Local Browser`)
  - Search by student name (debounced)
  - Filter by active status (`All Status`, `Active Only`, `Inactive Only`)
  - Sort by average marks (high → low / low → high), name, enrollment date, or roll number
  - Pagination (`5`, `10`, `20`, `50` records per page)
  - Responsive desktop table and mobile card views
  - **Reset Demo Data** button with confirmation dialog (restores 12 sample records)
- **Full Student CRUD (localStorage)**
  - Add new student with dynamic subject marks (`0–100`) and duplicate roll-number / email validation
  - View student details with subject-level progress bars
  - Edit student details and scores
  - Quick partial update panel (name, department, active status)
  - Delete student with confirmation modal
- **Demo Authentication UI**
  - One-click **Continue with Demo Account** (`demo@deptpulse.edu`)
  - Registration with full-name, email, password-strength, and confirmation validation
  - Plaintext passwords are **never** stored in `localStorage` (salted SHA-256 verifier via Web Crypto API for demo sign-in checks)
  - Logout ends only the demo session without clearing student records
- **Contact Form (Local Demo)**
  - Name, Email, Subject, and Message validation
  - Saves submissions in `localStorage` with a live **Saved Demo Messages** list and delete control
  - Clearly notes messages are stored locally and not sent to an email inbox

## Running the Frontend Locally

No environment variables or backend startup are required:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite (default `http://localhost:5173`).

### Testing, Linting & Build

```bash
cd frontend
npm run lint     # ESLint check
npm test         # Vitest unit tests (localStorage CRUD, auth, contact)
npm run build    # Production Vite build -> dist/
```

## Project Structure

```text
P7/
├── README.md
├── .gitignore
├── frontend/                   # Standalone deployed DeptPulse React + Vite app
│   ├── vercel.json             # Vite build config, security headers & SPA routing
│   ├── .env.example            # Notes zero required runtime env vars
│   └── src/
│       ├── data/demoData.js
│       ├── services/
│       │   ├── storageService.js
│       │   ├── authService.js
│       │   └── contactService.js
│       ├── api/studentService.js   # Local browser CRUD/search/filter/sort/pagination layer
│       ├── context/
│       ├── components/
│       ├── pages/
│       └── tests/studentService.test.js
└── student-api/                # Preserved original Express/Mongoose backend source (unused in Demo Mode)
```

## Deployment Notes

- The deployed Vercel project (`deptpulse-student-portal`) builds only `frontend/` with `npm run build` → `dist/` and uses SPA fallback routing in [frontend/vercel.json](./frontend/vercel.json).
- The original `student-api/` backend source remains preserved in this repository for assignment reference, but the deployed frontend has **zero runtime dependency** on it and never makes requests to `localhost` or any external API.
- Previous backend-focused architecture and API documentation remain available in [PROJECT_ARCHITECTURE.md](./PROJECT_ARCHITECTURE.md), [API_DOCUMENTATION.md](./API_DOCUMENTATION.md), and [TESTING_REPORT.md](./TESTING_REPORT.md).
