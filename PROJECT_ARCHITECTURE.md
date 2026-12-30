# Project Architecture — Program 07 (DeptPulse)

## 1. High-Level System Architecture

```mermaid
flowchart TD
    UI["React Frontend (Vite SPA)\nfrontend/src/"]
    SVC["API Service Layer\napiClient.js + studentService.js"]
    MW["Express Middleware Pipeline\nHelmet → CORS → Rate Limit → JSON Limit → Sanitize"]
    ROUTES["Routes\nauthRoutes.js | studentRoutes.js"]
    VAL["Validation & Auth\nexpress-validator | protect (JWT)"]
    CTRL["Controllers\nauthController.js | studentController.js"]
    MODEL["Mongoose Models\nStudent | User | RefreshToken"]
    DB[("MongoDB Database\nstudents | users | refreshtokens")]

    UI --> SVC
    SVC -->|"HTTPS / JSON + Bearer JWT"| MW
    MW --> ROUTES
    ROUTES --> VAL
    VAL --> CTRL
    CTRL --> MODEL
    MODEL --> DB
```

## 2. MVC Pattern Mapping

| MVC Layer | Project Files | Responsibility |
| --- | --- | --- |
| **Model** | `student-api/models/Student.js`, `User.js`, `RefreshToken.js` | Defines MongoDB document schemas, validation rules, indexes, bcrypt pre-save hashing, `averageMarks` virtual, and JSON transforms stripping internal/secret fields (`password`, `__v`). |
| **View** | `frontend/src/pages/*`, `frontend/src/components/*` | React UI rendering JSON API payloads with accessible forms, loading states, empty states, error alerts, toast notifications, and destructive-action confirmation modals. |
| **Controller** | `student-api/controllers/studentController.js`, `authController.js` | Implements application workflows: CRUD operations, MongoDB aggregation for search/sort/pagination, authentication, bcrypt verification, refresh-token rotation, and reuse detection. |
| **Routes** | `student-api/routes/studentRoutes.js`, `authRoutes.js` | Maps HTTP verbs and URLs to middleware chains and controller handlers. |
| **Middleware** | `student-api/middleware/*`, `validators/*` | Cross-cutting concerns: JWT verification, RBAC helper (`authorizeRoles`), input validation, NoSQL/prototype sanitization, and centralized error formatting. |

## 3. Complete Request Lifecycle

### Example A: Authenticated Student Query (`GET /api/students?page=1&limit=10&search=ra&sort=marks`)

1. **React Dashboard** calls `getAllStudents({ page: 1, limit: 10, search: 'ra', sort: 'marks' })` in `frontend/src/api/studentService.js`.
2. **`apiClient.js`** reads `VITE_API_URL`, attaches `Authorization: Bearer <accessToken>`, and sends the `GET` request.
3. **Express Global Middleware** (`app.js`):
   - Strips `X-Powered-By`.
   - Applies Helmet security headers.
   - Checks request `Origin` against the `CLIENT_URL` CORS allowlist.
   - Applies API rate limiting (`300` requests / 15 min).
   - Parses JSON (max `100kb`) and runs `sanitizeMiddleware` to strip `$`-prefixed, dotted, and prototype-pollution keys.
4. **Router & Protection** (`routes/studentRoutes.js`):
   - Runs `protect` (`middleware/authMiddleware.js`): verifies JWT HS256 signature, expiration, `type === 'access'`, and confirms the user still exists in MongoDB.
   - Runs `listStudentsValidator` + `validateRequest`: validates `page >= 1`, `1 <= limit <= 100`, `search` length <= 100, and `sort` against an explicit allowlist.
5. **Controller** (`controllers/studentController.js`):
   - Escapes `search` with `escapeRegex()` to prevent regex injection/ReDoS.
   - Runs a single MongoDB aggregation pipeline:
     - `$match`: safe case-insensitive match on `name`.
     - `$addFields`: computes `averageMarks` rounded to 2 decimal places (`0` when `marks` is empty).
     - `$facet`: runs sorted/paginated `data` slice and `totalCount` in parallel inside MongoDB.
6. **JSON Response**: Returns `{ success: true, data: [...], total, page, limit, totalPages }` with HTTP `200`.
7. **React View**: Updates KPI cards, table/card list, and pagination controls from the server response.

### Example B: Contact Form Persistence (`POST /api/students`)

1. Signed-in user fills out `ContactPage.jsx` (`name`, `rollNumber`, `email`, optional `department`, `subject`/`score`, `message`).
2. `ContactPage` calls `createStudent(payload)` → `POST /api/students` with Bearer JWT.
3. Express validates token, validates fields via `createStudentValidator`, and picks only allowlisted schema fields (`pickAllowedFields`).
4. `Student.create(payload)` validates schema rules and inserts into the MongoDB `students` collection.
5. If `rollNumber` or `email` already exists, MongoDB throws `E11000` → `errorMiddleware.js` returns HTTP `409 Conflict`.
6. On success, returns HTTP `201 Created` with the saved document (including `_id` and computed `averageMarks`).
7. React displays the saved document ID and links straight to `/students/:id` and the Dashboard.

### Example C: Token Refresh & Reuse Detection (`POST /api/auth/refresh`)

1. When a protected API call returns `401`, `apiClient.js` invokes a single-flight refresh request (concurrent `401` responses share the same refresh promise so they do not trigger false token reuse).
2. Server verifies the refresh JWT using `JWT_REFRESH_SECRET` (distinct from `JWT_SECRET`) and looks up its **SHA-256 hash** in `RefreshToken`.
3. If the stored record is missing or expired → HTTP `401`.
4. If the stored record is already **revoked** → reuse detected; server revokes **all** active refresh tokens for that user and returns HTTP `401`.
5. Otherwise, server issues a new `accessToken` (`7d`) and `refreshToken` (`30d`), stores the new hash, marks the old hash revoked with `replacedByTokenHash`, and returns HTTP `200`.
6. `apiClient.js` saves the new tokens and retries the original request seamlessly.

## 4. Security Architecture Summary

- **Password Security**: `bcrypt` with 12 salt rounds; `password` marked `select: false` and excluded in `toJSON`.
- **Refresh Token Security**: Raw tokens are never stored in MongoDB; only SHA-256 hashes are persisted, with a MongoDB TTL index on `expiresAt` for automatic cleanup.
- **Role Protection**: Registration hardcodes `role: 'user'` to prevent mass-assignment privilege escalation.
- **Injection Protection**: Recursive key sanitizer blocks `$`, `.`, `__proto__`, `constructor`, and `prototype`; `escapeRegex` protects `$regex` search; `express-validator` enforces allowlists and strict types.
- **Error Hygiene**: Centralized `errorMiddleware.js` omits stack traces and hides internal 500 error messages whenever `NODE_ENV === 'production'`.
- **Secrets Management**: Zero hardcoded JWT secrets or credentials; `config/env.js` validates secret presence, minimum length (32 chars), and distinctness on startup.
- **Browser Storage Trade-off**: Because the assignment specification issues tokens in JSON bodies, the React client stores tokens in `localStorage`. In a hardened production deployment, pairing HTTPS with a strict CSP and moving refresh tokens to `HttpOnly; Secure; SameSite=Strict` cookies further mitigates XSS token exfiltration.

## 5. Sorting Calculation Details

Sorting by marks (`sort=marks`, `sort=-marks`, `sort=marks_desc`, or `sort=marks_asc`) uses the student's computed **arithmetic mean** (`averageMarks`) across all entries in `marks[]`, rounded to 2 decimal places:

- Students with an empty `marks` array have `averageMarks = 0`.
- Default `sort=marks` orders highest-to-lowest (`averageMarks: -1`), with `_id: 1` as a deterministic tie-breaker.
- `sort=marks_asc` orders lowest-to-highest (`averageMarks: 1, _id: 1`).
