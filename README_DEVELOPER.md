# LMS - Developer README

This document gives a concise overview of the Library Management System (LMS) project, how its parts work, how authentication works, how to run it locally, and common developer tasks.

## Project layout

- backend/
  - package.json, server.js
  - controllers/ — authController.js, bookController.js, memberController.js, issueController.js, statisticsController.js
  - routes/ — authRoutes.js, bookRoutes.js, memberRoutes.js, issueRoutes.js, statsRoutes.js
  - db/ — knex.js, Knexfile.js
  - seeds/ — seed files (e.g. `01_seed_admin.js`)
  - sql/ — `library_tables.sql` (Postgres schema)
  - middlewares/ — `authMiddleware.js` (JWT verification)

- frontend/
  - package.json, vite.config.js
  - src/
    - interceptor/ApiClient.jsx — small fetch wrapper that sets Authorization header
    - context/AuthContext.jsx — login/logout, token persistence (localStorage), verify on mount
    - components/ — Header, Navigation, LoginPage
    - pages/ — BooksPage.jsx, MembersPage.jsx, IssuesPage.jsx

## Architecture overview

- Backend: Node.js + Express with Knex for DB access. Default Knex config uses Postgres in `db/Knexfile.js`.
- Frontend: React + Vite + Tailwind (utility classes used in components). A tiny ApiClient handles JSON requests and bearer token injection.
- Authentication: JWT-based. Login returns { token, user } and frontend stores token in memory and localStorage; subsequent requests include `Authorization: Bearer <token>`.

## Authentication flow (how it works)

1. Client posts to POST /api/auth/login with { email, password }.
2. Server verifies password (bcrypt) and responds with a JWT and user object: `{ token, user }`.
3. Frontend stores token via `api.setToken(token)` and persists to `localStorage` (key `lms_token`).
4. On mount, `AuthContext` reads the persisted token, sets it on the ApiClient, and calls GET /api/auth/verify.
5. Protected backend routes use `authMiddleware` which extracts the token from the Authorization header, verifies it with `JWT_SECRET`, and sets `req.user`.

## Key endpoints

- Authentication
  - POST /api/auth/register — register a user
  - POST /api/auth/login — login and receive JWT
  - GET /api/auth/verify — verify token and get user

- Books (protected)
  - GET /api/books
  - GET /api/books/:id
  - POST /api/books
  - PUT /api/books/:id
  - DELETE /api/books/:id

- Members (protected)
  - GET /api/members
  - GET /api/members/:id
  - POST /api/members
  - PUT /api/members/:id
  - DELETE /api/members/:id

- Issues (protected)
  - GET /api/issues
  - GET /api/issues/:id
  - POST /api/issues
  - PUT /api/issues/:id/return — mark returned
  - GET /api/issues/overdue

Notes: Some backend controllers use snake_case column names (`book_id`, `member_id`, `due_date`) while frontend components were adapted to send those keys.

## Database

- Schema for Postgres is available at `backend/sql/library_tables.sql` (creates users, books, members, issues).
- Knex is configured in `backend/db/Knexfile.js`. By default the development client is configured for Postgres. You can switch to sqlite3 for easier local dev (edit `Knexfile.js` development.client and connection).
- There's a seed `backend/seeds/01_seed_admin.js` that inserts an admin user (email: `admin@example.com`, password: `admin123`) — change before production.

## Running locally (PowerShell on Windows)

1. Backend

```powershell
cd "C:\Users\Anishp310\Desktop\New folder\lms\backend"
npm install
# create a .env file in backend/ with DB and JWT settings (example below)
npm run dev
```

Example `.env` (development):
```
PORT=5000
NODE_ENV=development
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_db_password
DB_NAME=library_db
JWT_SECRET=some_strong_secret
```

2. Seed admin user (optional)

```powershell
npx knex seed:run --knexfile db/Knexfile.js --env development
```

3. Frontend

```powershell
cd "C:\Users\Anishp310\Desktop\New folder\lms\frontend"
npm install
npm run dev
# Open the Vite URL printed in the terminal (usually http://localhost:5173 or 5174)
```

## Developer tips & common issues

- If you see DB connection errors on backend start, verify your `.env` settings and that Postgres is running. The server tests the DB with `select 1+1` before listening.
- If frontend JSX parse errors reference files with `.js` extension containing JSX, ensure components with JSX use `.jsx` extension (project already adjusted `AuthContext.jsx`).
- Tailwind directives are in `frontend/src/index.css` (`@tailwind base; @tailwind components; @tailwind utilities;`). Ensure your Vite + PostCSS setup is installed (Tailwind is in package.json). If CSS at-rules show lint warnings in editor, the dev server still processes them.

## Next improvements (recommended)

- Convert `sql/library_tables.sql` into Knex migrations and add seed files for books/members to make the dev setup reproducible.
- Add server-side role check middleware (e.g., `requireAdmin`) to complement frontend role-based UI gating.
- Implement refresh tokens for better session management.
- Add unit/integration tests for critical flows (auth, issue/return lifecycle).

## Quick reference commands

- Run backend: `npm run dev` (in `backend/`)
- Run frontend: `npm run dev` (in `frontend/`)
- Run seeds: `npx knex seed:run --knexfile db/Knexfile.js --env development`

---
If you'd like, I can also:
- convert the SQL to Knex migrations and switch development to sqlite3 for zero-dependency local runs,
- add server-side admin role middleware and apply it to sensitive routes,
- or produce a short Postman collection for the main endpoints.

Feel free to tell me which of the above you'd like next.
