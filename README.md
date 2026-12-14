# CareerLaunch — Resume, Interview & Placement Copilot

> AI-powered platform for freshers and placement officers.  
> ATS resume scoring · skill-gap roadmap · mock interviews · job matching · push alerts

---

## Architecture

```mermaid
graph TD
    subgraph Clients
        W[React Web<br/>Vite + Tailwind]
        F[Flutter Mobile<br/>Android / iOS]
    end

    subgraph API["Express API  :5000"]
        R[REST Routes<br/>JWT + Role Guards]
        ML[Rate Limiter<br/>Helmet · CORS · Sanitise]
        AH[express-async-errors<br/>Centralised Error Handler]
    end

    subgraph AI["Gemini AI  –  3-key rotation"]
        A1[Analyser Agent<br/>ATS score · suggestions]
        A2[Gap Mapper Agent<br/>Skill-gap roadmap]
        A3[Matcher Agent<br/>Job match score]
        A4[Interview Coach<br/>Questions · Evaluation]
        A5[Documents Agent<br/>Cover letter · LinkedIn]
    end

    subgraph Storage
        DB[(MongoDB<br/>Mongoose)]
        S3[(AWS S3<br/>or Local Disk)]
    end

    subgraph Push
        FCM[Firebase Cloud Messaging<br/>Job-match alerts ≥ 70%]
    end

    W  -->|HTTPS / REST| R
    F  -->|HTTPS / REST| R
    R  --> ML --> AH
    R  -->|async pipeline| A1 --> A2 --> A3
    R  -->|on demand| A4
    R  -->|on demand| A5
    A1 --> DB
    A2 --> DB
    A3 --> DB
    A4 --> DB
    A5 --> DB
    R  --> S3
    A3 -->|score ≥ 70| FCM --> F
```

---

## Folder structure

```
resumechecker/
├── server/                     Express API
│   ├── src/
│   │   ├── agents/             analyserAgent, gapMapperAgent, matcherAgent,
│   │   │                       interviewCoachAgent, documentsAgent
│   │   ├── config/             db.js  gemini.js  storage.js
│   │   ├── controllers/        auth  resume  job  roadmap  match
│   │   │                       interview  application  officer
│   │   │                       documents  notification
│   │   ├── middleware/         auth.js  errorHandler.js  sanitise.js
│   │   │                       upload.js  validate.js
│   │   ├── models/             User  Resume  Job  Roadmap  Match
│   │   │                       InterviewSession  Application
│   │   │                       CoverLetter  Batch  DeviceToken
│   │   ├── routes/             (one file per domain)
│   │   ├── scripts/            seed.js
│   │   ├── services/           fcmService.js
│   │   ├── utils/              apiResponse.js  parseJson.js
│   │   │                       textExtractor.js  schemas.js
│   │   └── __tests__/          scoring  middleware  auth  jobs
│   │                           applications  roadmap  interview
│   ├── docs/                   openapi.yaml  (Swagger)
│   └── uploads/                local file storage (dev only)
│
├── web/                        React + Vite frontend
│   └── src/
│       ├── components/         Layout  ScoreGauge  ScoreBreakdown
│       │                       RoadmapCard  MatchScoreBar
│       │                       JobDetailDrawer  PostJobModal
│       │                       StudentDetailModal
│       ├── context/            AuthContext
│       ├── hooks/              useMatchBadge
│       ├── pages/              Dashboard  Upload  Analysis  JobBoard
│       │                       Interview  Kanban  Documents
│       │                       OfficerDashboard  Login  Register
│       └── services/           api.js  (Axios client)
│
├── mobile/                     Flutter app
│   └── lib/
│       ├── core/
│       │   ├── api/            api_client.dart  (Dio + JWT)
│       │   ├── models/         user  resume  job  application
│       │   │                   interview_session
│       │   └── services/       auth  resume  job  application
│       │                       interview  document  officer
│       │                       notification
│       ├── features/
│       │   ├── auth/           login_screen  register_screen
│       │   ├── dashboard/      dashboard_screen
│       │   ├── resume/         upload_resume_screen  analysis_screen
│       │   ├── jobs/           job_board_screen
│       │   ├── tracker/        kanban_screen
│       │   ├── interview/      interview_screen  interview_history_screen
│       │   ├── documents/      documents_screen
│       │   ├── officer/        officer_dashboard_screen
│       │   └── notifications/  notifications_screen
│       └── shared/
│           ├── theme/          app_theme.dart
│           └── widgets/        cl_card  score_ring  status_badge
│                               loading_overlay
│
└── docs/                       Additional documentation
```

---

## Quick start

### Prerequisites

| Tool | Version |
|---|---|
| Node.js | 18 + |
| MongoDB | 6 + (local or Atlas) |
| Flutter | 3.24 + (mobile only) |
| Gemini API keys | 3 × from [Google AI Studio](https://aistudio.google.com/) |

### 1 — Clone and install

```bash
# Server
cd server && npm install

# Web
cd ../web && npm install
```

### 2 — Configure environment

```bash
cp server/.env.example server/.env
```

Open `server/.env` and fill in:

| Variable | Required | Notes |
|---|---|---|
| `MONGODB_URI` | ✅ | `mongodb://localhost:27017/careerlaunch` |
| `JWT_SECRET` | ✅ | Any long random string |
| `GEMINI_API_KEY_1` | ✅ | First Gemini key |
| `GEMINI_API_KEY_2` | ✅ | Second Gemini key (quota rotation) |
| `GEMINI_API_KEY_3` | ✅ | Third Gemini key (quota rotation) |
| `USE_LOCAL_STORAGE` | — | `true` to skip S3 (default for dev) |
| `AWS_*` | — | Only needed in production with S3 |
| `FIREBASE_*` | — | Only needed for real push notifications |
| `MATCH_ALERT_THRESHOLD` | — | Default `70` |
| `LINKEDIN_JOBS_FEED_URL` | — | Authorized LinkedIn partner feed returning normalized `{ jobs: [...] }`; enables six-hour sync |
| `LINKEDIN_SYNC_TOKEN` | — | Bearer token for the authorized feed and protected sync endpoint |

LinkedIn job sync requires access to an authorized LinkedIn Talent/partner feed; CareerLaunch does not scrape LinkedIn pages. The agent upserts feed listings by LinkedIn job ID, deactivates listings missing from a successful full snapshot, and places active listings on the existing website job board. A connector may also POST normalized listings to `/api/jobs/sync/linkedin` with `x-linkedin-sync-token` set to `LINKEDIN_SYNC_TOKEN` and a JSON body such as `{ "jobs": [{ "id": "...", "title": "...", "company": "...", "url": "https://...", "description": "...", "requiredSkills": ["React"] }] }`. Send `completeSnapshot: true` only when the payload contains the full current feed.

When uploading a resume, students can select one of these listings to tailor ATS feedback, requirement matching, and line-by-line rewrites to that job description. The video mock interview uses browser camera recording and speech-to-text; recordings stay local to the browser and only the transcript is sent for AI evaluation.

### 3 — Seed demo data

```bash
cd server && npm run seed
```

Creates:

| Account | Email | Password |
|---|---|---|
| Placement Officer | officer@careerlaunch.dev | Officer@123 |
| Student (Arjun) | arjun@careerlaunch.dev | Student@123 |
| Student (Meera) | meera@careerlaunch.dev | Student@123 |
| Student (Rahul) | rahul@careerlaunch.dev | Student@123 |
| + 2 more students | see seed.js | Student@123 |

Also creates 10 job listings.

### 4 — Run

```bash
# Terminal 1 — API
cd server && npm run dev
# → http://localhost:5000
# → http://localhost:5000/api/docs   (Swagger)
# → http://localhost:5000/health

# Terminal 2 — Web
cd web && npm run dev
# → http://localhost:5173
```

### 5 — Flutter (mobile)

See `mobile/mobile_setup.md` for the full guide. Quick start:

```bash
# 1. Place google-services.json in mobile/android/app/
# 2. Place GoogleService-Info.plist in mobile/ios/Runner/

cd mobile
flutter pub get

# Android emulator (points to 10.0.2.2:5000 by default)
flutter run

# Real device or custom API host
flutter run --dart-define=API_BASE_URL=http://192.168.1.X:5000/api
```

---

## Tests

```bash
cd server

# Unit tests only (no DB needed, instant)
npm run test:unit

# All tests (needs MongoDB running)
npm test
```

| Suite | Tests | What it covers |
|---|---|---|
| `scoring.test.js` | 11 | parseJsonSafe, ATS breakdown validation, readiness formula |
| `middleware.test.js` | 17 | Sanitise XSS stripping, Zod schemas |
| `auth.test.js` | 7 | Register, login, duplicate, bad password, /me guard |
| `jobs.test.js` | 7 | Public list, filters, role-based create/update/delete |
| `applications.test.js` | 8 | Kanban CRUD, duplicate guard, status moves |
| `roadmap.test.js` | 5 | Roadmap fetch, toggle on/off, closure % recalc |
| `interview.test.js` | 9 | Full session lifecycle with mocked AI agent |
| **Total** | **64** | |

---

## AI agent design

Each agent in `server/src/agents/` follows the same pattern:

```
Input validation  →  System prompt  →  Gemini call (rotating key)
  →  parseJsonSafe  →  Zod schema validation  →  retry ×2  →  return
```

- Gemini keys rotate round-robin: each call uses the next key in `[KEY_1, KEY_2, KEY_3]`.
- Resume text is **never** logged or stored as plain text — only a SHA-256 hash is kept for cache invalidation.
- All agent responses are validated with Zod before saving to MongoDB. Malformed JSON triggers up to 2 retries.

---

## API summary

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | — | Register |
| POST | `/api/auth/login` | — | Login, returns JWT |
| GET | `/api/auth/me` | 🔑 | Current user |
| POST | `/api/resumes` | 🔑 | Upload resume (PDF/DOCX ≤ 5 MB) |
| GET | `/api/resumes/:id/analysis` | 🔑 | Full analysis result |
| POST | `/api/resumes/:id/reanalyse` | 🔑 | Re-trigger analysis |
| GET | `/api/jobs` | — | Job board (paginated, filterable) |
| POST | `/api/jobs` | 🔑 Officer | Create job listing |
| GET | `/api/matches/:resumeId` | 🔑 | AI match scores for a resume |
| GET | `/api/roadmap/:resumeId` | 🔑 | Skill-gap roadmap |
| PATCH | `/api/roadmap/:resumeId/skills/:skillId/toggle` | 🔑 | Mark skill done/undone |
| POST | `/api/interviews/sessions` | 🔑 | Start mock interview |
| POST | `/api/interviews/sessions/:id/answers` | 🔑 | Submit answer |
| POST | `/api/interviews/sessions/:id/complete` | 🔑 | Get final feedback |
| GET | `/api/applications/kanban` | 🔑 | Kanban board (all 5 columns) |
| POST | `/api/applications` | 🔑 | Track a job |
| PATCH | `/api/applications/:id` | 🔑 | Move column / add notes |
| POST | `/api/documents/cover-letter` | 🔑 | Generate cover letter |
| POST | `/api/documents/linkedin-summary` | 🔑 | Generate LinkedIn summary |
| GET | `/api/officer/dashboard` | 🔑 Officer | Batch readiness overview |
| GET | `/api/officer/analytics` | 🔑 Officer | Charts data |
| GET | `/api/officer/students/not-ready` | 🔑 Officer | Below-threshold list |
| GET | `/api/officer/export/csv` | 🔑 Officer | Download CSV |
| POST | `/api/notifications/register` | 🔑 | Register FCM device token |
| POST | `/api/notifications/test` | 🔑 | Send test push |

Full interactive spec: `http://localhost:5000/api/docs`

---

## Security hardening (Stage 6)

| Layer | Measure |
|---|---|
| Headers | `helmet` with strict CSP — no inline scripts, no framing |
| CORS | Whitelist from `CLIENT_URL` env var; multiple origins comma-separated |
| Input | Zod schemas on every write route; HTML stripped from all JSON fields |
| File upload | MIME type whitelist (PDF/DOCX), 5 MB hard limit via multer |
| Auth | JWT HS256, 7-day expiry; role guard on every protected route |
| Rate limiting | 100 req/15 min global; 10 req/min on AI endpoints |
| Errors | Stack traces hidden in production; PII never logged |
| MongoDB | Parameterised queries via Mongoose (no string interpolation) |

---

## Deployment

### Server (Railway / Render / Fly.io)

```bash
# Build command  (none needed — plain Node)
# Start command
node src/index.js

# Required env vars in dashboard:
# MONGODB_URI, JWT_SECRET, GEMINI_API_KEY_1/2/3
# AWS_* (or USE_LOCAL_STORAGE=false + object storage URL)
# FIREBASE_* (for push)
# CLIENT_URL (comma-separated if multiple)
# NODE_ENV=production
```

### Web (Vercel / Netlify)

```bash
cd web
npm run build          # outputs dist/

# Vercel
vercel --prod

# Netlify
netlify deploy --prod --dir=dist
```

Set `VITE_API_URL` if the API is on a different domain, then update `web/src/services/api.js` `baseURL`.

### Flutter (Play Store / App Store)

```bash
# Android release APK
cd mobile
flutter build apk --release \
  --dart-define=API_BASE_URL=https://your-api.example.com/api

# iOS archive (macOS only)
flutter build ipa --release \
  --dart-define=API_BASE_URL=https://your-api.example.com/api
```

Required before release:
- `google-services.json` in `android/app/`
- `GoogleService-Info.plist` in `ios/Runner/`
- Signing certificates configured in Xcode / `key.properties`

---

## Gemini key rotation

`server/src/config/gemini.js` cycles across the three keys on every call:

```
Call 1 → KEY_1
Call 2 → KEY_2
Call 3 → KEY_3
Call 4 → KEY_1  ...
```

Each resume analysis makes ~3 agent calls (Analyser, Gap Mapper, Matcher), spreading the load evenly across all three quota pools.

---

## Push notification flow

```
Resume upload → analysis pipeline completes
  → Matcher Agent scores every active job
  → For each match where score ≥ MATCH_ALERT_THRESHOLD (default 70):
      → fcmService.sendMatchAlerts()
      → Looks up DeviceToken(s) for the student
      → firebase-admin sends via FCM
      → Flutter receives: "🎯 85% match — Frontend Developer at Zomato"
      → match.notificationSent = true  (no duplicate)
```

In development (no Firebase credentials): push calls are mocked and logged to console.
