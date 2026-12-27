# Peethani Mounika — Full-Stack Personal Portfolio & Admin CMS

A production-ready, dynamic personal portfolio website built with an **editorial minimalism** aesthetic and a complete, secure **Admin CMS** backed by Node.js, Express, MongoDB Atlas, Cloudinary, Redis (optional locally), GitHub REST API, and Socket.IO.

All portfolio content — hero copy, about, skills, projects, galleries, experience, education, certifications, languages, resume PDF, social links, theme accent color, and contact messages — is stored in MongoDB and managed through `/admin/*` without editing source code.

---

## Features

- **Editorial Minimalist Public Portfolio**: Asymmetrical typography-first design (`Playfair Display`, `Manrope`, `DM Mono`), warm off-white paper canvas, charcoal ink contrast, subtle hairline dividers, Framer Motion reveals with `prefers-reduced-motion` support, and configurable accent color.
- **Complete Admin CMS (`/admin/*`)**: Full CRUD, publish/unpublish toggles, display ordering, live site preview, dashboard metrics, and audit activity log.
- **Persistent Secure Authentication**:
  - `bcrypt` password hashing
  - JWT access + rotating refresh tokens stored in **HTTP-only cookies** (zero `localStorage` tokens)
  - SHA-256 hashed refresh sessions persisted in MongoDB
  - Double-submit **CSRF protection** (`pm_csrf` cookie + `X-CSRF-Token` header, works in both same-origin dev proxy and cross-origin production)
  - Backend **login rate limiting** (5 failed attempts / 15 min per IP returning HTTP `429`, Redis-backed in production with automatic in-memory fallback locally) + progressive account lockout
  - Helmet security headers, MongoDB operator sanitization, strict CORS allowlist
- **Centralized Cloudinary Media Library**:
  - JPG / JPEG / PNG / WEBP images (max 5 MB) and PDFs (max 10 MB)
  - Genuine **magic-byte file signature validation** (rejects spoofed/disguised files)
  - **SHA-256 deduplication** reuses existing Cloudinary URLs instead of uploading duplicates
  - Reference-counting cleanup deletes previous Cloudinary assets only when no MongoDB document references them
- **Automatic GitHub Project Importer**:
  - Validates legitimate `github.com/<owner>/<repo>` URLs
  - Fetches repo metadata, languages, topics, license, stars, forks, `README.md`, and README/social preview images
  - Parses README into overview, problem statement, objectives, features, technologies, installation, usage, dependencies, and architecture (never fabricates missing fields)
  - **SSRF protection** restricts external image downloads to trusted GitHub HTTPS hosts and blocks private/loopback IP ranges
  - **Duplicate detection** offers **Update Existing Project** with field-by-field diff and protects manually edited fields and selected images
  - Never auto-publishes imported projects; private repos remain draft-only
- **Real-Time Synchronization (Socket.IO)**: Publishes live updates to open portfolio tabs immediately after MongoDB writes finish, with automatic reconnect refetch and API fallback.
- **Downloadable Resume Management**: Upload and replace the resume PDF via `/admin/settings` → Cloudinary → MongoDB.

---

## Folder Structure

```text
├── package.json              # Root scripts (install:all, dev, build, start, seed)
├── .env.example              # Environment variable template
├── server/
│   ├── server.js             # Express + HTTP + Socket.IO entry point
│   ├── config/               # env, MongoDB, Cloudinary, Redis
│   ├── models/               # Admin, Project, Education, Certification, Experience, Media, Contact, Settings, Activity
│   ├── middleware/           # auth, csrf, rateLimit, upload, validate, errorHandler
│   ├── services/             # cloudinary, media dedup/ref cleanup, ssrfGuard, readmeParser, github, token, activity
│   ├── validators/           # express-validator schemas
│   ├── controllers/          # REST controllers for every resource
│   ├── routes/               # publicRoutes & adminRoutes
│   ├── sockets/              # Socket.IO emitter
│   ├── scripts/seed.js       # Idempotent resume + admin seed script
│   └── tests/security.test.js
└── client/
    ├── index.html
    ├── vite.config.js
    ├── vercel.json
    └── src/
        ├── styles/index.css
        ├── services/         # Axios client (CSRF in memory) & Socket.IO client
        ├── context/          # AuthContext, PortfolioContext, ToastContext
        ├── components/       # Header, Footer, Lightbox, MediaPickerModal, ConfirmDialog, MotionPrimitives
        ├── layouts/          # PublicLayout, AdminLayout
        ├── sections/         # Hero, About, Skills, Projects, Experience, Education, Certifications, Languages, Contact
        ├── pages/            # HomePage, ProjectDetailPage, NotFoundPage
        └── admin/            # Login, Dashboard, Projects, GitHub Import/Sync, Experience, Education, Certifications, Media, Messages, Settings
```

---

## Local Setup

### 1. Install dependencies
```bash
npm run install:all
```
*(If root `concurrently` isn't installed yet, also run `npm install` at the project root.)*

### 2. Configure environment variables
Copy `.env.example` to `server/.env` and fill in your credentials:

- `MONGODB_URI` — MongoDB Atlas connection string
- `JWT_ACCESS_SECRET` & `JWT_REFRESH_SECRET` — two distinct random strings:
  ```bash
  node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
  ```
- `ADMIN_EMAIL` & `ADMIN_PASSWORD` — initial administrator credentials (used by `npm run seed`)
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` — for permanent image & PDF uploads
- `REDIS_URL` — optional locally (recommended in production for distributed rate limiting)
- `GITHUB_TOKEN` — optional (raises GitHub API rate limit & allows importing private repositories)

### 3. Seed initial portfolio & admin user
This script is **idempotent** and populates **only** the verified resume details (Certifications is intentionally left empty so none are fabricated):
```bash
npm run seed
```

### 4. Run development servers
```bash
npm run dev
```
- Public portfolio: `http://localhost:5173`
- Admin CMS: `http://localhost:5173/admin/login`
- Backend API: `http://localhost:5000/api/health`

### 5. Run automated tests & production build
```bash
npm run test:server
npm run build
```

---

## Production Deployment

### Backend (Render / Railway)
1. Root Directory: `server`
2. Build Command: `npm install`
3. Start Command: `npm start`
4. Set environment variables:
   - `NODE_ENV=production`
   - `CLIENT_URL=https://<your-vercel-app>.vercel.app`
   - `ALLOWED_ORIGINS=https://<your-vercel-app>.vercel.app`
   - `TRUST_PROXY=1`
   - `COOKIE_SECURE=true`
   - `COOKIE_SAMESITE=none` *(required when frontend and backend are on different HTTPS domains)*
   - `MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - `REDIS_URL` *(e.g. Upstash / Render Redis / Redis Cloud)*
   - `GITHUB_TOKEN` *(optional)*
5. Run `npm run seed` once from the backend shell (with `ADMIN_EMAIL` and `ADMIN_PASSWORD` set) to create the admin account and initial resume records.

### Frontend (Vercel)
1. Root Directory: `client`
2. Build Command: `npm run build`
3. Output Directory: `dist`
4. Environment Variables:
   - `VITE_API_URL=https://<your-backend>.onrender.com`
   - `VITE_SOCKET_URL=https://<your-backend>.onrender.com`
5. `client/vercel.json` handles SPA route rewrites for `/projects/:id` and `/admin/*`.

---

## Post-Setup Checklist (Inside Admin CMS)
After signing in at `/admin/login`:
1. Go to **Settings** → upload your **Resume PDF**, add your **GitHub** and **LinkedIn** URLs, and optionally upload a profile portrait.
2. Go to **Education** → upload real logos/campus images if available.
3. Go to **Projects** → add screenshots/thumbnails, or use **Import from GitHub** to import repositories as drafts and review before publishing.
4. Go to **Certifications** → add certificates when ready (the public section appears automatically once at least one certificate is published).

