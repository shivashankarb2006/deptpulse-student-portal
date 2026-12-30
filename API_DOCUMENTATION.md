# API Documentation — Student Management REST API

**Base URL (development):** `http://localhost:3001`

## Response Conventions

### Success Response
```json
{
  "success": true,
  "data": {}
}
```

### Paginated List Response
```json
{
  "success": true,
  "data": [],
  "total": 42,
  "page": 1,
  "limit": 10,
  "totalPages": 5
}
```

### Error Response
```json
{
  "success": false,
  "message": "Student not found"
}
```
Validation errors (`400`) also include an `errors` array:
```json
{
  "success": false,
  "message": "Each mark score must be a number between 0 and 100",
  "errors": [
    {
      "field": "marks[0].score",
      "message": "Each mark score must be a number between 0 and 100"
    }
  ]
}
```

## HTTP Status Codes

| Code | Meaning |
| --- | --- |
| `200` | Request succeeded (read, update, login, refresh, logout) |
| `201` | Resource created (register, create student) |
| `204` | Resource deleted (empty response body) |
| `400` | Invalid input, malformed JSON, invalid ObjectId, or validation failure |
| `401` | Missing, invalid, expired, or revoked JWT token / invalid credentials |
| `403` | Disallowed CORS origin or insufficient role permissions |
| `404` | Route or student record not found |
| `409` | Duplicate email or roll number (`E11000`) |
| `413` | Request body exceeds `100kb` limit |
| `429` | Rate limit exceeded |
| `500` | Internal server error (stack traces hidden in production) |

---

## Health Endpoint

### `GET /health`
- **Authentication:** None
- **Response (`200`):**
```json
{
  "status": "ok",
  "database": "connected"
}
```
> `database` reflects the genuine `mongoose.connection.readyState` (`connected`, `connecting`, `disconnecting`, or `disconnected`).

---

## Authentication Endpoints

Rate limits: `30` requests / 15 min on `/register` & `/login`; `60` requests / 15 min on `/refresh` & `/logout`.

### `POST /api/auth/register`
- **Authentication:** None
- **Request Body:**
```json
{
  "name": "Department Admin",
  "email": "admin@college.edu",
  "password": "Password123"
}
```
  - `name`: string, 2–100 chars (required)
  - `email`: valid email, normalized lowercase, unique (required)
  - `password`: 8–128 chars, must include uppercase, lowercase, and digit (required)
  - Any client-supplied `role` field is ignored; accounts default to `"user"`.
- **Response (`201`):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "67714a...",
      "name": "Department Admin",
      "email": "admin@college.edu",
      "role": "user"
    },
    "accessToken": "<jwt-7d>",
    "refreshToken": "<jwt-30d>",
    "tokenType": "Bearer",
    "expiresIn": "7d"
  }
}
```
- **Errors:** `400` validation failure, `409` duplicate email.

### `POST /api/auth/login`
- **Authentication:** None
- **Request Body:**
```json
{
  "email": "admin@college.edu",
  "password": "Password123"
}
```
- **Response (`200`):** Same `data` shape as `/register`.
- **Errors:** `400` validation failure, `401` invalid email or password.

### `POST /api/auth/refresh`
- **Authentication:** None (requires valid unrevoked refresh token in body)
- **Request Body:**
```json
{
  "refreshToken": "<jwt-30d>"
}
```
- **Response (`200`):** Returns rotated `accessToken`, new `refreshToken`, `user`, `tokenType`, and `expiresIn`. Previous refresh token is revoked immediately.
- **Errors:** `400` missing token, `401` invalid, expired, or revoked token (reusing a revoked token revokes all tokens for that user).

### `POST /api/auth/logout`
- **Authentication:** None (requires refresh token in body)
- **Request Body:**
```json
{
  "refreshToken": "<jwt-30d>"
}
```
- **Response (`200`):**
```json
{
  "success": true,
  "data": { "message": "Logged out successfully" }
}
```

### `GET /api/auth/me`
- **Authentication:** `Authorization: Bearer <accessToken>`
- **Response (`200`):**
```json
{
  "success": true,
  "data": {
    "id": "67714a...",
    "name": "Department Admin",
    "email": "admin@college.edu",
    "role": "user"
  }
}
```
- **Errors:** `401` unauthorized.

---

## Student CRUD Endpoints

All `/api/students` routes require `Authorization: Bearer <accessToken>`.

### Student Schema

| Field | Type | Required | Rules / Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Auto | MongoDB document identifier |
| `name` | String | Yes | Trimmed, 2–100 characters |
| `rollNumber` | String | Yes | Trimmed, uppercased, unique, 2–32 chars |
| `email` | String | Yes | Trimmed, lowercased, unique, valid email |
| `marks` | Array | No | Up to 50 `{ subject: String (1–80), score: Number (0–100) }`; default `[]` |
| `enrolledAt` | Date | No | ISO 8601 date; default current date |
| `isActive` | Boolean | No | Default `true` |
| `department` | String | No | Trimmed, max 100 chars; default `""` |
| `message` | String | No | Trimmed, max 1000 chars; default `""` |
| `averageMarks` | Number | Computed | Mean of `marks[].score` rounded to 2 decimals (`0` when empty) |
| `createdAt` | Date | Auto | Managed by Mongoose `timestamps` |
| `updatedAt` | Date | Auto | Managed by Mongoose `timestamps` |

### `GET /api/students`
Lists students with pagination, safe name search, and sorting.

- **Query Parameters:**
  - `page` (optional, integer `1–100000`, default `1`)
  - `limit` (optional, integer `1–100`, default `10`)
  - `search` (optional, string max `100` chars; regex-escaped case-insensitive match on `name`)
  - `sort` (optional, allowlisted):
    - `marks`, `-marks`, `marks_desc` → highest `averageMarks` first
    - `marks_asc` → lowest `averageMarks` first
    - `name`, `-name`, `rollNumber`, `-rollNumber`, `enrolledAt`, `-enrolledAt`, `createdAt`, `-createdAt`
    - default: `-createdAt`
- **Example:** `GET /api/students?page=1&limit=10&search=ra&sort=marks`
- **Response (`200`):**
```json
{
  "success": true,
  "data": [
    {
      "_id": "67714b...",
      "name": "Rahul Nair",
      "rollNumber": "CS303",
      "email": "rahul@college.edu",
      "marks": [
        { "subject": "Math", "score": 80 },
        { "subject": "CS", "score": 90 }
      ],
      "enrolledAt": "2026-01-16T00:00:00.000Z",
      "isActive": true,
      "department": "Computer Science",
      "message": "",
      "averageMarks": 85,
      "createdAt": "2026-01-16T00:00:00.000Z",
      "updatedAt": "2026-01-16T00:00:00.000Z"
    }
  ],
  "total": 42,
  "page": 1,
  "limit": 10,
  "totalPages": 5
}
```
- **Errors:** `400` invalid query params, `401` unauthorized.

### `GET /api/students/:id`
- **Response (`200`):** `{ "success": true, "data": { ...student } }`
- **Errors:** `400` invalid ObjectId, `401` unauthorized, `404` Student not found.

### `POST /api/students`
Creates a new student record (also used by the React portfolio Contact Form).

- **Request Body:**
```json
{
  "name": "Aarav Sharma",
  "rollNumber": "CS2026001",
  "email": "aarav.sharma@college.edu",
  "department": "Computer Science",
  "marks": [
    { "subject": "Data Structures", "score": 92 },
    { "subject": "Database Systems", "score": 88 }
  ],
  "enrolledAt": "2026-01-12T00:00:00.000Z",
  "isActive": true,
  "message": "Enrolled via department portal."
}
```
- **Response (`201`):** `{ "success": true, "data": { ...createdStudent } }`
- **Errors:** `400` validation failure, `401` unauthorized, `409` duplicate `rollNumber` or `email`.

### `PUT /api/students/:id`
Performs **full replacement** according to the schema. Required fields (`name`, `rollNumber`, `email`) must be supplied; omitted optional fields reset to defaults (`marks: []`, `isActive: true`, `enrolledAt: now`, `department: ""`, `message: ""`).

- **Response (`200`):** `{ "success": true, "data": { ...updatedStudent } }`
- **Errors:** `400` validation / invalid ID, `401` unauthorized, `404` Student not found, `409` duplicate `rollNumber` or `email`.

### `PATCH /api/students/:id`
Performs **partial update** on only the supplied allowlisted fields. Empty body returns `400`.

- **Request Body Example:**
```json
{
  "isActive": false,
  "department": "AI & Data Science"
}
```
- **Response (`200`):** `{ "success": true, "data": { ...updatedStudent } }`
- **Errors:** `400` validation / empty body / invalid ID, `401` unauthorized, `404` Student not found, `409` duplicate `rollNumber` or `email`.

### `DELETE /api/students/:id`
Deletes a student record permanently.

- **Response (`204`):** Empty body.
- **Errors:** `400` invalid ObjectId, `401` unauthorized, `404` Student not found.
