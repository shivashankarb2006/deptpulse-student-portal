# Testing & Verification Report — Program 07

**Date:** 2026-12-29  
**Environment:** Windows, Node.js `v22.23.2`, npm `10.9.8`, MongoDB `7.0.24` (isolated via `mongodb-memory-server`)

> **Important Transparency Note on MongoDB:** No local `mongod` installation or `MONGODB_URI` environment variable was present on this machine. All automated backend integration tests and live HTTP end-to-end checks were executed against a real isolated MongoDB `7.0.24` server started by `mongodb-memory-server`. When `student-api/server.js` was started with the placeholder `MONGODB_URI` in `.env`, it honestly refused to start (`exit code 1`) rather than falsely reporting a database connection.

## 1. Summary Table

| Check | Tool / Command | Result |
| --- | --- | --- |
| Backend ESLint | `cd student-api && npm run lint` | **PASS** (0 errors, 0 warnings) |
| Frontend ESLint | `cd frontend && npm run lint` | **PASS** (0 errors, 0 warnings) |
| Backend Integration Suite | `cd student-api && npm test` | **PASS** (19/19 passed, 0 failed) |
| Frontend Unit Tests | `cd frontend && npm test` | **PASS** (4/4 passed, 0 failed) |
| Frontend Production Build | `cd frontend && npm run build` | **PASS** (`dist/` built cleanly) |
| Live HTTP E2E (UI + API + MongoDB) | Node fetch script against `:5174` & `:3001` | **PASS** (12/12 assertions passed) |
| Placeholder `MONGODB_URI` Guard | `cd student-api && node server.js` | **PASS** (exited `1`, refused false connection) |
| `.env` Gitignore Verification | `git check-ignore -v student-api/.env frontend/.env` | **PASS** (both `.env` ignored, `.env.example` tracked) |
| Hardcoded Secret Scan | PowerShell `Select-String` scan | **PASS** (no hardcoded secrets/URIs in source) |
| Interactive Visual Browser QA | Built-in `webview_browser` subagent | **BLOCKED** (no Hub window attached to conversation) |

## 2. Backend Integration Test Results (`node --test tests/api.test.js`)

Executed against real isolated MongoDB `7.0.24` (`127.0.0.1/test`).  
**Total:** `19` tests across `5` suites — **19 passed, 0 failed, 0 skipped.**

### Suite 1 — Server Health, Database & Security Baseline
- [x] `GET /health` returns `200`, `{ status: "ok", database: "connected" }`, and confirms `mongoose.connection.readyState === 1` (`21ms`)
- [x] Sets Helmet security headers (`X-Content-Type-Options`, `X-Frame-Options`) and removes `X-Powered-By` (`6ms`)
- [x] Rejects disallowed browser origins via CORS allowlist with `403` (`5ms`)
- [x] Returns `404` JSON response for unknown routes (`7ms`)
- [x] Handles malformed JSON payloads cleanly with `400` (`14ms`)

### Suite 2 — Authentication & JWT Security
- [x] `POST /api/auth/register` creates user with bcrypt-hashed password (`$2[aby]$`), SHA-256-hashed refresh token in DB, `7d` access token expiry (`exp - iat === 604800`), hides password, and prevents client-supplied `role: "admin"` escalation (`246ms`)
- [x] `POST /api/auth/register` rejects duplicate email with `409` (`315ms`)
- [x] `POST /api/auth/register` validates email format and password strength (`16ms`)
- [x] `POST /api/auth/login` succeeds with valid credentials (`525ms`)
- [x] `POST /api/auth/login` rejects wrong password and unknown email with `401` (`456ms`)
- [x] Rejects protected `/api/students` requests without token, with invalid token, expired token, or refresh token used as Bearer token (`401`) (`230ms`)
- [x] `GET /api/auth/me` returns authenticated user without password (`227ms`)
- [x] `POST /api/auth/refresh` rotates refresh tokens and triggers reuse detection revoking active family tokens when a revoked token is presented (`241ms`)
- [x] `POST /api/auth/logout` revokes refresh token so subsequent refresh returns `401` (`223ms`)

### Suite 3 — Student CRUD REST API & Validation
- [x] Full lifecycle: `POST` (`201`, trimming/casing normalization, computed `averageMarks`, MongoDB persistence check), `GET` all (`200`), `GET /:id` (`200`), `PATCH` partial update preserving omitted fields (`200`), `PUT` full replacement resetting omitted optional fields (`200`), `DELETE` (`204` empty body), subsequent `GET /:id` (`404`) (`260ms`)
- [x] Rejects invalid ObjectId with `400` and missing valid ObjectId with `404` (`215ms`)
- [x] Returns `409` on case-insensitive duplicate `rollNumber` and duplicate `email` (`225ms`)
- [x] Validates marks score bounds (`0–100`), rejects empty `PATCH` (`400`), and strips NoSQL `$set` injection keys (`400`) (`226ms`)

### Suite 4 — Pagination, Search, and Sorting
- [x] Pagination (`page=1&limit=2`, `page=2&limit=2`, `total=5`, `totalPages=3`), descending/ascending `averageMarks` sorting (empty `marks` sorted as `0`), case-insensitive name search (`search=ra`), regex-special-char safety (`search=.*` returns `0` matches), rejects excessive `limit=500` (`400`), and rejects invalid `sort=password` (`400`) (`239ms`)

## 3. Frontend Unit Tests (`vitest run`)

**Total:** `4` tests in `src/tests/studentService.test.js` — **4 passed, 0 failed.**

- [x] Computes `averageMarks` accurately including empty array
- [x] Calls `GET /api/students` with `page`, `limit`, `search`, `sort`, and `Authorization: Bearer` header
- [x] Supports `createStudent`, `getStudentById`, `updateStudent` (`PUT`), `patchStudent` (`PATCH`), and `204` `deleteStudent`
- [x] Persists tokens on `registerUser` / `loginUser` and transparently rotates tokens via `POST /api/auth/refresh` on `401`, retrying the original request

## 4. Live HTTP End-to-End Verification

Executed against two running processes (Vite dev server on `http://localhost:5174` + Express API on `http://localhost:3001` connected to isolated MongoDB `7.0.24` with 6 seeded students):

```text
LIVE_UI_OK: 200 title matched DeptPulse
LIVE_HEALTH_OK: {"status":"ok","database":"connected"} ACAO: http://localhost:5174
LIVE_CORS_PREFLIGHT_OK: 204 ALLOW_ORIGIN: http://localhost:5174
LIVE_REGISTER_OK: 201 qa.live@college.edu expiresIn: 7d
LIVE_PAGINATION_OK: total= 6 totalPages= 2 top= Priya Nair 93.67
LIVE_SEARCH_OK: search=ra count= 3 names= [ 'Aarav Sharma', 'Meera Krishnan', 'Karan Patel' ]
LIVE_CONTACT_CREATE_OK: 201 6b338d8b38c2662e1090be60 CS2026042 avg= 91
LIVE_COUNT_AFTER_CREATE_OK: total= 7
LIVE_PATCH_OK: 200 isActive= false marksPreserved= 1
LIVE_DELETE_OK: 204 emptyBody= true
LIVE_COUNT_RESTORED_OK: total= 6
LIVE_REFRESH_OK: 200 rotated= true
LIVE_LOGOUT_OK: 200
```

## 5. Issues Found & Resolved During Verification

1. **ESLint 9 JSX unused-vars false positives (`frontend/eslint.config.js`)**: Default `@eslint/js` flagged JSX components as unused. Updated rule with `varsIgnorePattern: '^[A-Z_]'` and added a fast-refresh directive in `ScoreBadge.jsx` → re-ran lint (`0 errors, 0 warnings`).
2. **Port `5173` conflict during live testing**: Port `5173` was already occupied on the host. Launched the temporary test Vite server on `5174` without terminating the user's existing process.
3. **PowerShell inline quoting on `node -e`**: Executed the live E2E verification script from a dedicated `.mjs` file for clean Windows execution.

## 6. Known Limitations / Unverified Items

- **Interactive visual browser QA & browser console capture** could not be executed in this session because the built-in browser tool returned `conversation is not open in any Hub window`. Please open the running frontend in Chrome/Edge DevTools once you add your `MONGODB_URI` to perform the final visual walkthrough and screenshot capture for submission.
- **Persistent MongoDB instance (`MONGODB_URI`)**: Not yet configured in `student-api/.env` because no external MongoDB Atlas credentials or local `mongod` service were provided. Supply your URI to run `npm start` against your persistent database.
- **npm audit notices**: Both `npm install` runs reported transitive dev-dependency audit notices (e.g., `tar`/`eslint` transitive chains). Run `npm audit` after upgrading major packages if desired for long-term maintenance; do not blindly run `--force` before re-testing.
