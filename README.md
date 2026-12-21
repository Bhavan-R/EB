# BidyutVaani — AI-Powered Electricity Consumer Grievance Intelligence Platform

![Stack](https://img.shields.io/badge/Frontend-React%20%7C%20Vite%20%7C%20Tailwind-0b1f33)
![Backend](https://img.shields.io/badge/Backend-FastAPI%20%7C%20SQLAlchemy-2563eb)
![Database](https://img.shields.io/badge/Database-PostgreSQL%20%7C%20PostGIS-1e40af)
![AI](https://img.shields.io/badge/AI-Google%20Gemini%20SDK-059669)

---

## 1. Project Title

**BidyutVaani** — AI-Powered Electricity Consumer Grievance Intelligence Platform.

## 2. Project Overview

BidyutVaani is a full-stack utility grievance management platform that connects electricity consumers, distribution division officials, and system administrators. Citizens can report outages, equipment faults, and electrical safety emergencies using text (Odia, English, and other supported languages), photographs, and voice recordings. On the backend, Google Gemini analyzes multimodal inputs into structured JSON, PostGIS groups nearby duplicate reports into master incidents, and role-based dashboards manage SLA tracking and verified restoration workflows.

## 3. Problem Statement

Conventional electricity complaint portals rely on manual phone entry or rigid text forms, making it difficult for citizens to describe faults in regional languages, attach visual evidence, or flag life-threatening hazards rapidly. At the same time, utility divisions receive duplicate outage calls from the same street or distribution transformer (DTR), delaying prioritization and masking systemic faults.

## 4. Objectives

- Enable accessible multilingual grievance reporting via text, image, and voice.
- Automatically detect and elevate safety emergencies (Priority 0) with mandatory human verification.
- Cluster nearby and DTR-linked duplicate complaints into master incidents **without deleting** any citizen report.
- Provide division-scoped operational queues, SLA tracking, analytics, and an interactive GIS map.
- Maintain strict security with server-side Gemini API key isolation, bcrypt hashing, JWT authentication, and RBAC.

## 5. Key Features

- **Professional Full-Screen Responsive UI**: Navy/white utility SaaS interface built with React, Tailwind CSS, Recharts, and Leaflet.js.
- **Landing Page & Public Reference Tracker**: Live DB demonstration metrics, workflow overview, emergency protocol, and privacy-safe reference ID lookup.
- **JWT Auth & RBAC**: Citizen registration, login/logout, backend-enforced roles (`citizen`, `official`, `admin`).
- **Multimodal Complaint Submission**: Text, JPEG/PNG/WebP photo upload (≤ 10 MB), audio upload (≤ 20 MB), optional browser GPS with manual fallback.
- **Google Gemini Integration (`google-genai` SDK)**: Structured JSON extraction for complaints, image fault observations, audio transcription/translation, and a compact floating AI assistant chatbot with honest fallback mode when unconfigured.
- **Duplicate Complaint Clustering**: Spatial proximity + category + time window + DTR identifier + text similarity scoring, preserving all consumer reports under a `MasterIncident`.
- **Interactive Live GIS Map**: Leaflet + OpenStreetMap showing complaints, priority markers, electricity divisions, category/priority filters, legend, and search.
- **Official & Admin Dashboards**: KPI cards, charts, search/filter/sort/pagination tables, assignment/status modals, documented rejection reasons, user/division management, AI/ML service status, and configurable settings.
- **Modular ML Pipeline**: LightGBM (restoration duration) + XGBoost (SLA breach risk) + SHAP explainability, clearly separated into training and prediction with explicit labeling of synthetic development data.

## 6. User Roles

| Role | Access Scope |
|------|--------------|
| `citizen` | Submit complaints, upload evidence, view/track only their own complaints, receive notifications, manage profile. |
| `official` | View/manage complaints assigned to their division, update statuses, add public/internal remarks, review suspected duplicates, view analytics & GIS map. |
| `admin` | Full system-wide access across all divisions, user/official CRUD, division CRUD, app settings, AI/ML diagnostics, analytics. |

## 7. Complete Technology Stack

- **Frontend**: React 18, Vite 6, JavaScript, Tailwind CSS 3, React Router DOM 6, Axios, Recharts, Leaflet.js, Lucide React icons, Vitest + React Testing Library.
- **Backend**: Python 3.12+ (tested on Python 3.14), FastAPI, Pydantic v2, SQLAlchemy 2, bcrypt, PyJWT, python-dotenv, Pytest, HTTPX.
- **Database**: PostgreSQL 16 + PostGIS 3.4 (primary target, with SQLite local development/test fallback).
- **AI**: Google Gemini API via official `google-genai` Python SDK.
- **ML**: LightGBM, XGBoost, Scikit-learn, Pandas, NumPy, Joblib, SHAP.
- **Maps**: Leaflet.js + OpenStreetMap tiles.
- **Deployment Targets**: Vercel (frontend), Render (backend), hosted PostgreSQL + PostGIS database.

## 8. System Architecture

See [docs/architecture.md](docs/architecture.md) for the complete architecture diagram, layer responsibilities, and safety/security design principles.

## 9. Complete Folder and File Structure

```text
.
├── frontend/
│   ├── public/
│   │   ├── favicon.svg
│   │   └── assets/
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/          # Badges, BrandLogo, EmptyState, LoadingSpinner, Modal, StatCard
│   │   │   ├── layout/          # AppLayout, PublicNavbar, Footer
│   │   │   ├── dashboard/       # AnalyticsCharts (Recharts)
│   │   │   ├── complaints/      # ComplaintTable, StatusTimeline
│   │   │   ├── maps/            # ComplaintMap (Leaflet + OSM)
│   │   │   └── chatbot/         # FloatingChatbot (bottom-right circular widget)
│   │   ├── pages/
│   │   │   ├── LandingPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   ├── RegisterPage.jsx
│   │   │   ├── CitizenDashboard.jsx
│   │   │   ├── OfficialDashboard.jsx
│   │   │   ├── AdminDashboard.jsx
│   │   │   ├── SubmitComplaint.jsx
│   │   │   ├── ComplaintDetails.jsx
│   │   │   ├── ComplaintHistory.jsx
│   │   │   ├── LiveMap.jsx
│   │   │   ├── NotificationsPage.jsx
│   │   │   ├── ProfilePage.jsx
│   │   │   └── NotFound.jsx
│   │   ├── services/            # api, authService, complaintService, dashboardService, locationService, aiService, chatbotService
│   │   ├── hooks/               # useAppHooks (useAuth, useToast)
│   │   ├── context/             # AuthContext, ToastContext
│   │   ├── utils/               # constants, formatters
│   │   ├── routes/              # ProtectedRoute
│   │   ├── test/                # setup.js, App.test.jsx
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── vercel.json
│   └── vite.config.js
├── backend/
│   ├── app/
│   │   ├── api/v1/              # auth, complaints, ai, chatbot, dashboard, analytics, locations, notifications, admin
│   │   ├── core/                # config, security, dependencies, rate_limit
│   │   ├── database/            # connection, init_db
│   │   ├── models/              # user, division, master_incident, complaint, attachment, status_history, remark, notification, app_setting
│   │   ├── schemas/             # auth, complaint, ai, admin, dashboard, common
│   │   ├── services/            # gemini_service, complaint_service, duplicate_service, priority_service, gis_service, notification_service
│   │   ├── ml/                  # data/generate_synthetic_data.py, train.py, predict.py, explainability.py, models/
│   │   ├── utils/               # files, geo
│   │   └── main.py
│   ├── tests/                   # conftest, test_auth, test_complaints, test_ai_and_dashboards
│   ├── uploads/
│   ├── Dockerfile
│   ├── render.yaml
│   ├── requirements.txt
│   └── .env.example
├── database/
│   ├── schema.sql
│   ├── migrations/001_initial_postgis.sql
│   └── seed.py
├── docs/
│   ├── architecture.md
│   └── api-documentation.md
├── .gitignore
├── docker-compose.yml
└── README.md
```

## 10. Frontend Architecture

- `src/services/api.js`: Shared Axios instance injecting `Authorization: Bearer <token>` and broadcasting 401 expiry events.
- `src/context/AuthContext.jsx`: Hydrates `/auth/me`, manages login/register/logout.
- `src/routes/ProtectedRoute.jsx`: Guards role-specific routes cleanly.
- `src/components/chatbot/FloatingChatbot.jsx`: Compact fixed circular button in the bottom-right corner visible on every route.

## 11. Backend Architecture

FastAPI application rooted at `backend/app/main.py` with lifespan initialization (`init_db()`), CORS middleware, static `/uploads` mount, centralized unhandled exception handler, rate limiting, and modular routers under `/api/v1`.

## 12. AI/ML Architecture

- **Gemini AI (`backend/app/services/gemini_service.py`)**: Uses the official `google-genai` SDK (`from google import genai`). Never exposes `GEMINI_API_KEY` outside the backend.
- **ML Pipeline (`backend/app/ml/`)**:
  - `data/generate_synthetic_data.py`: Generates 1,200 **synthetic** development records (explicitly flagged `data_source="synthetic_demo"`).
  - `train.py`: Trains LightGBM (`LGBMRegressor`) for restoration duration and XGBoost (`XGBClassifier`) for SLA breach risk (with Scikit-learn GradientBoosting fallback if optional wheels are unavailable).
  - `predict.py`: Safely loads models from `backend/app/ml/models/`. If no trained artifact exists, returns `available: false` and a transparent notice rather than fabricated scores.
  - `explainability.py`: Uses `shap.TreeExplainer` when trained models and `shap` are present.

## 13. Gemini API Integration

Capabilities:
- **Complaint Understanding**: Odia/English extraction of category, fault description, landmarks, severity, emergency clues, and suggested priority.
- **Image Inspection**: Detects visible issues (damaged poles, fallen trees, damaged transformers, exposed wires). Explicitly states that a photo cannot prove whether a wire is energized.
- **Voice Understanding**: Transcribes supported audio formats (Odia, English, Hindi) for citizen review before submission.
- **Assistant Chatbot**: Contextual grievance/safety assistant at `/api/v1/chatbot/message`.

## 14. Database Architecture

Primary target: **PostgreSQL 16 + PostGIS 3.4** with `GEOGRAPHY(Point, 4326)` columns, GiST spatial indexes, and PostgreSQL triggers that automatically sync `geom` from `latitude` and `longitude`.

For quick local development without PostgreSQL installed, `backend/.env` supports `DATABASE_URL=sqlite:///./bidyutvaani_dev.db` with automatic Haversine spatial fallback.

## 15. Database Schema Explanation

| Table | Purpose |
|-------|---------|
| `electricity_divisions` | Utility divisions with code, district, contact details, and spatial coordinates (`geom`). |
| `users` | Citizens, officials, and admins (`role` check constraint, bcrypt `password_hash`, `division_id`). |
| `master_incidents` | Cluster records grouping nearby/DTR-linked duplicate complaints. |
| `complaints` | Core grievance table with unique `reference_number`, priority 0–3, workflow status, SLA timestamps, AI JSON, ML outputs, and spatial `geom`. |
| `complaint_attachments` | Uploaded image/audio evidence metadata. |
| `complaint_status_history` | Immutable audit trail of every workflow transition. |
| `official_remarks` | Public or internal staff remarks attached to complaints. |
| `notifications` | User alerts (assignments, status updates, P0 safety notices). |
| `app_settings` | Configurable SLA hours, duplicate thresholds, and helpline metadata. |

## 16. API Endpoint Documentation

See [docs/api-documentation.md](docs/api-documentation.md) for detailed payloads and query parameters. Live Swagger UI runs at `http://localhost:8000/docs`.

## 17. Prerequisites and Software Requirements

- **Node.js**: 20+ (LTS) and **npm** 10+
- **Python**: 3.12+ (recommended; also verified on Python 3.14)
- **PostgreSQL 16** with **PostGIS 3.4** (or Docker Desktop to run PostgreSQL+PostGIS via `docker-compose.yml`)
- **Git**

## 18. Installation Instructions

Clone the repository and navigate to its root directory:

```powershell
git clone <your-repository-url>
cd EB
```

## 19. PostgreSQL Installation and Setup

**Option A — Docker (recommended, includes PostGIS automatically):**
```powershell
docker compose up -d db
```

**Option B — Native installation:**
- **Windows**: Install PostgreSQL 16 from https://www.postgresql.org/download/windows/ and select **PostGIS** inside Stack Builder.
- **Ubuntu/Debian**: `sudo apt update && sudo apt install -y postgresql postgis`
- **macOS (Homebrew)**: `brew install postgresql@16 postgis`

## 20. PostGIS Extension Setup

Connect to the newly created `bidyutvaani` database and enable PostGIS:

```sql
CREATE EXTENSION IF NOT EXISTS postgis;
SELECT PostGIS_Version();
```

## 21. Database Creation

Run via `psql`:

```powershell
psql -U postgres -c "CREATE DATABASE bidyutvaani;"
psql -U postgres -c "CREATE USER bidyutvaani_user WITH PASSWORD 'your_secure_password';"
psql -U postgres -c "GRANT ALL PRIVILEGES ON DATABASE bidyutvaani TO bidyutvaani_user;"
psql -U postgres -d bidyutvaani -c "CREATE EXTENSION IF NOT EXISTS postgis;"
psql -U bidyutvaani_user -d bidyutvaani -f database/schema.sql
```

## 22. Environment Variable Configuration

Copy both example files to create actual `.env` files (never commit `.env` files):

**Windows PowerShell (from repo root):**
```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

**Linux / macOS (from repo root):**
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Generate a strong `SECRET_KEY` and paste it into `backend/.env`:
```powershell
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

## 23. Gemini API Key Generation Instructions

1. Visit Google AI Studio: https://aistudio.google.com/apikey
2. Sign in with your Google account.
3. Click **Create API key** and copy the generated key securely.
4. Do **not** commit or share this key publicly.

## 24. Exact Location to Paste the Gemini API Key

Open **`backend/.env`** and update line:

```env
GEMINI_API_KEY=PASTE_YOUR_REAL_GEMINI_API_KEY_HERE
GEMINI_MODEL=gemini-2.5-flash
```

> **Security rule:** Never place `GEMINI_API_KEY` inside `frontend/.env` or any React component. All Gemini requests go strictly through FastAPI.

## 25. Frontend Dependency Installation

Run from `frontend/`:

```powershell
cd frontend
npm install
```

## 26. Backend Virtual Environment Setup

Run from `backend/`:

**Windows PowerShell:**
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

**Linux / macOS:**
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
```

## 27. Python Dependency Installation

With the virtual environment active inside `backend/`:

```powershell
pip install --upgrade pip
pip install -r requirements.txt
```

## 28. Database Initialization

From `backend/` (with virtual environment active):

```powershell
python -m app.database.init_db
```

*(If running PostgreSQL without Docker, ensure `DATABASE_URL` in `backend/.env` matches your credentials. To test quickly without PostgreSQL, set `DATABASE_URL=sqlite:///./bidyutvaani_dev.db` in `backend/.env`.)*

## 29. Sample Data Seeding

From the **repository root** (with `backend\.venv` active):

```powershell
python database/seed.py
```

All seeded records are explicitly flagged as sample/demo data. To skip demo accounts, set `ALLOW_SEED_DEMO_ACCOUNTS=false` in `backend/.env`.

## 30. How to Start the Backend

From **`backend/`** (with virtual environment active):

```powershell
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

## 31. How to Start the Frontend

From **`frontend/`**:

```powershell
npm run dev
```

## 32. Exact Local Application URLs

- **Frontend Web App**: http://localhost:5173
- **Backend API Base**: http://localhost:8000/api/v1
- **Swagger / OpenAPI Docs**: http://localhost:8000/docs
- **Health Check**: http://localhost:8000/api/v1/health

## 33. How to Run Frontend and Backend Simultaneously

Open **two terminals**:

- **Terminal 1** (working directory: `backend/`):
  ```powershell
  .\.venv\Scripts\Activate.ps1
  uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
  ```
- **Terminal 2** (working directory: `frontend/`):
  ```powershell
  npm run dev
  ```

Or run the entire stack via Docker Compose from the repository root:
```powershell
docker compose up --build
```

## 34. How to Test the Application

**Backend tests (from `backend/` with `.venv` active):**
```powershell
pytest -v
```

**Frontend tests (from `frontend/`):**
```powershell
npm test
```

**Frontend production build check (from `frontend/`):**
```powershell
npm run build
```

**Optional: Train ML models on synthetic development dataset (from `backend/`):**
```powershell
python -m app.ml.train
```

## 35. How to Test Gemini Integration

1. Paste a valid key into `backend/.env` as `GEMINI_API_KEY=...` and restart the backend.
2. Check `GET http://localhost:8000/api/v1/ai/status` — it should return `"available": true`.
3. Open the bottom-right **BidyutVaani AI Assistant** widget and ask: *"What should I do if a wire falls near my house?"* — the header should show `Online · Gemini AI`.
4. Open **Submit Complaint**, enter text in Odia or English, and click **Analyze with Gemini AI**, or upload a photo/audio file to test multimodal inspection.

## 36. Demo Accounts (Development-Only)

Created strictly when running `python database/seed.py` with `ALLOW_SEED_DEMO_ACCOUNTS=true`.

Default development password (override with `DEMO_ACCOUNT_PASSWORD` env var): `BidyutDemo@2026`

| Role | Email | Notes |
|------|-------|-------|
| Admin | `admin@bidyutvaani.demo` | Full platform administration |
| Official (Bhubaneswar) | `official.bbsr@bidyutvaani.demo` | Scoped to `BED-BBSR-1` |
| Official (Cuttack) | `official.ctc@bidyutvaani.demo` | Scoped to `CED-CTC-1` |
| Citizen | `citizen@bidyutvaani.demo` | Consumer demo account |

## 37. Troubleshooting

- **`python` not found / Windows Store alias**: Ensure Python 3.12+ is installed from python.org or use `py -m venv .venv`.
- **`Activate.ps1` execution policy error**: Run `Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser`.
- **PostGIS extension error**: Confirm `postgis` package is installed on PostgreSQL and run `CREATE EXTENSION IF NOT EXISTS postgis;` as a superuser. If running locally without Postgres, switch `DATABASE_URL` in `backend/.env` to `sqlite:///./bidyutvaani_dev.db`.
- **Chatbot shows "Fallback Mode"**: Set `GEMINI_API_KEY` in `backend/.env` and restart `uvicorn`.
- **CORS error in browser**: Ensure `CORS_ORIGINS` in `backend/.env` includes `http://localhost:5173`.
- **ML prediction unavailable**: Normal until trained. Run `python -m app.ml.train` (synthetic dev data) or pass `--data path/to/real_history.csv`.

## 38. Security Notes

- Never commit `.env` files, API keys, or production database credentials.
- Change `SECRET_KEY` to a cryptographically random 64-character value before deployment.
- Set `ALLOW_SEED_DEMO_ACCOUNTS=false` and `DEBUG=false` in production.
- Rate limiting is in-memory per process; replace with Redis-backed rate limiting when scaling to multiple workers.
- Store uploaded attachments in private object storage (e.g., S3/GCS with signed URLs) for production deployments instead of public `/uploads`.

## 39. Deployment Instructions

- **Database**: Provision a managed PostgreSQL + PostGIS database (e.g., Render Postgres with PostGIS, Supabase, or Neon) and apply `database/schema.sql`.
- **Backend (Render)**: Connect repository using `backend/render.yaml`. Set `DATABASE_URL`, `SECRET_KEY`, `GEMINI_API_KEY`, `CORS_ORIGINS` (your Vercel URL), and `ALLOW_SEED_DEMO_ACCOUNTS=false`.
- **Frontend (Vercel)**: Import `frontend/` directory (`vercel.json` is pre-configured for SPA routing). Set `VITE_API_BASE_URL=https://<your-render-backend>.onrender.com/api/v1`.

## 40. Current Limitations

- **No real utility dataset bundled**: Seeded complaints, division coordinates, and ML training data are strictly synthetic/sample records for development and evaluation.
- **In-memory rate limiter**: Best suited for single-instance deployment; multi-worker clusters should adopt Redis.
- **Static upload serving**: Uploaded evidence files are served locally under `/uploads` in development; production requires authenticated/signed object storage.
- **SMS / Email gateway**: Notifications are persisted in-app; external SMS/email dispatch requires connecting a provider (e.g., Twilio/SES).

## 41. Future Enhancements

- Real-time WebSocket push alerts for Priority 0 incidents.
- SMS/WhatsApp intake webhook integration for feature-phone consumers.
- Redis-backed Celery workers for asynchronous media processing and SLA escalation jobs.
- Alembic versioned migration scripts for continuous schema evolution.
- Live feeder/substation GIS integration once authorized utility datasets are supplied.

## 42. Author / Team Contribution

- Built as **BidyutVaani — Electricity Consumer Grievance Intelligence Platform** using full-stack engineering, AI/ML safety-first practices, and modern utility portal design.
- Add team member names, roles, and contribution notes here for repository submissions.
