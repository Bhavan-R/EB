# BidyutVaani — System Architecture

## 1. High-Level Overview

BidyutVaani follows a clean, layered, full-stack architecture separating presentation, REST API orchestration, AI/ML services, spatial queries, and relational persistence.

```
┌───────────────────────────┐        HTTPS / JSON        ┌──────────────────────────────┐
│  React + Vite + Tailwind  │ ─────────────────────────► │    FastAPI (Python 3.12+)    │
│  Recharts · Leaflet · OSM │ ◄───────────────────────── │    Pydantic · JWT · RBAC     │
└───────────────────────────┘                            └──────────────┬───────────────┘
                                                                        │
                        ┌───────────────────────────────┬───────────────┴────────────────┐
                        ▼                               ▼                                ▼
            ┌───────────────────────┐      ┌────────────────────────┐      ┌──────────────────────────┐
            │ PostgreSQL + PostGIS  │      │ Google Gemini API SDK  │      │ Modular ML Pipeline      │
            │ SQLAlchemy ORM        │      │ (`google-genai`)       │      │ LightGBM / XGBoost /     │
            │ Spatial GiST Indexes  │      │ Text · Image · Audio   │      │ SHAP Explainability      │
            │ (SQLite dev fallback) │      │ Server-side key only   │      │ (Synthetic dev dataset)  │
            └───────────────────────┘      └────────────────────────┘      └──────────────────────────┘
```

## 2. Backend Layers

- `app/core/`: Environment config (`pydantic-settings`), bcrypt + PyJWT security, bearer auth dependencies, RBAC role guards, and sliding-window rate limiter.
- `app/database/`: SQLAlchemy engine/session management and `init_db.py` (creates tables and activates PostGIS columns, GiST indexes, and sync triggers on PostgreSQL).
- `app/models/`: 9 normalized SQLAlchemy models (`users`, `electricity_divisions`, `master_incidents`, `complaints`, `complaint_attachments`, `complaint_status_history`, `official_remarks`, `notifications`, `app_settings`).
- `app/schemas/`: Pydantic v2 request/response validation contracts.
- `app/services/`:
  - `gemini_service.py`: Official `google-genai` SDK integration for multilingual complaint extraction, multimodal image inspection, audio transcription/triage, and contextual chatbot replies. Falls back honestly when `GEMINI_API_KEY` is absent.
  - `priority_service.py`: Priority 0–3 scoring, safety keyword detection, SLA deadlines, and mandatory human verification enforcement for P0 emergencies.
  - `gis_service.py`: PostGIS `ST_DWithin` / `ST_Distance` queries on PostgreSQL; Haversine great-circle fallback on SQLite.
  - `duplicate_service.py`: Spatial + category + time window + DTR ID + Jaccard text similarity scoring. Preserves every consumer report and links related reports to a `MasterIncident`.
  - `complaint_service.py`: Complaint creation, reference number generation, RBAC access checks, workflow state transitions, documented rejection checks, and P0 human safety verification gates.
  - `notification_service.py`: Citizen and division-official alert creation.
- `app/ml/`: Decoupled training (`train.py`), synthetic development data generator (`data/generate_synthetic_data.py`), inference (`predict.py`), and SHAP explainability (`explainability.py`). Never fabricates predictions when models are absent.
- `app/api/v1/`: Modular REST routers mounted under `/api/v1`.

## 3. Frontend Architecture

- React 18 + Vite + Tailwind CSS v3 + React Router v6 + Axios.
- Design system: Deep Navy (`#071524`–`#102a43`), Electric Blue accents (`#2563eb`), cool grey surface canvas (`#f4f6f9`), crisp borders, responsive grids, collapsible mobile sidebar.
- Contexts & hooks: `AuthContext` (JWT hydration & auto-logout on 401), `ToastContext` (accessible feedback banners).
- Protected routing (`ProtectedRoute.jsx`) mirroring server-side RBAC.
- Interactive `ComplaintMap.jsx` built directly on Leaflet.js + OpenStreetMap tiles.
- Compact bottom-right `FloatingChatbot.jsx` connected directly to `/api/v1/chatbot/message`.

## 4. Security & Safety Design

1. Server-side `GEMINI_API_KEY` isolation — never bundled in frontend builds.
2. Password hashing using `bcrypt` (cost factor 12) directly.
3. Strict backend RBAC on every protected route (citizens see only their own records; officials are scoped to their division; admins have global management access).
4. Public registration hard-codes `role='citizen'`.
5. Public tracking (`/complaints/track/{ref}`) and public GIS markers omit personal phone/email/consumer numbers.
6. Upload validation enforces MIME type allow-lists and file size limits (10 MB images, 20 MB audio).
7. Priority 0 safety emergencies require explicit human field verification before closing, resolving, or rejecting.
8. Image analysis explicitly disclaims that photographs cannot prove whether a conductor is energized.
