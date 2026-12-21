# BidyutVaani — REST API Documentation

Base URL (local development): `http://localhost:8000/api/v1`

Interactive OpenAPI / Swagger documentation is automatically served at `http://localhost:8000/docs`.

---

## Health

### `GET /health`
Returns API status, active database dialect (`postgresql` or `sqlite`), Gemini configuration status, and ML model availability.

---

## Authentication

### `POST /auth/register`
Creates a new `citizen` account.
```json
{
  "full_name": "Ananya Behera",
  "email": "ananya@example.com",
  "phone": "9876543210",
  "password": "StrongPassword123",
  "consumer_number": "CONS-10482",
  "district": "Khordha"
}
```
Response (`201 Created`): `{ "access_token", "token_type": "bearer", "expires_in_minutes", "user" }`.

### `POST /auth/login`
Authenticates an existing user and returns a signed JWT access token.
```json
{ "email": "citizen@bidyutvaani.demo", "password": "<password>" }
```

### `GET /auth/me` *(Auth required)*
Returns the authenticated user profile.

### `PATCH /auth/me` *(Auth required)*
Updates `full_name`, `phone`, `consumer_number`, or `district`.

---

## Complaints

### `GET /complaints/meta/options`
Returns valid categories, statuses, districts, and active electricity divisions.

### `GET /complaints/track/{reference_number}`
Public-safe tracking lookup. Excludes private contact details (`phone`, `email`).

### `POST /complaints` *(Auth required)*
Registers a grievance, computes priority/SLA, runs duplicate detection (`MasterIncident`), attaches ML prediction metadata (or clearly labeled unavailable state), and dispatches notifications.
```json
{
  "consumer_name": "Ananya Behera",
  "consumer_number": "CONS-10482",
  "phone": "9876543210",
  "category": "Exposed live wire",
  "description": "Snapped overhead conductor near lane 4.",
  "original_language": "en",
  "district": "Khordha",
  "division_id": 1,
  "location_text": "Saheed Nagar Lane 4",
  "dtr_identifier": "DTR-DEMO-SN04",
  "latitude": 20.2918,
  "longitude": 85.8442,
  "is_emergency": true
}
```

### `GET /complaints` *(Auth required, RBAC-scoped)*
Query parameters: `search`, `status`, `category`, `priority`, `district`, `division_id`, `duplicate_only`, `sort_by`, `sort_order`, `page`, `page_size`.

### `GET /complaints/{id}` *(Auth required, RBAC-scoped)*
Returns full complaint detail including attachments, status history, remarks (internal remarks visible only to staff), AI/ML outputs, and linked complaints.

### `POST /complaints/{id}/attachments?file_type=image|audio&analyze=true|false` *(Auth required)*
Multipart upload for evidence files (JPEG/PNG/WebP ≤ 10 MB; MP3/WAV/OGG/WebM/M4A/AAC ≤ 20 MB).

### `PATCH /complaints/{id}/status` *(Official / Admin)*
Transitions workflow status (`Submitted → Under Review → Assigned → In Progress → Resolved → Closed`, or `Rejected` with `rejection_reason`). Priority 0 requires `human_safety_verified: true` to resolve, close, or reject.

### `POST /complaints/{id}/assign` *(Official / Admin)*
Assigns division (admin only for cross-division), official, and/or priority.

### `POST /complaints/{id}/remarks` *(Official / Admin)*
Adds a public or internal remark. Public remarks notify the consumer.

### `PATCH /complaints/{id}/duplicate` *(Official / Admin)*
Updates duplicate review status (`unique`, `suspected_duplicate`, `confirmed_duplicate`).

---

## AI & Chatbot (Server-Side Google Gemini)

Rate limited per client IP via `RATE_LIMIT_AI_PER_MIN`.

- `GET /ai/status` — Checks whether `GEMINI_API_KEY` is configured.
- `POST /ai/analyze-complaint` — JSON body `{ text, language_hint?, district? }`. Extracts structured category, summary, severity, emergency indicators, and suggested priority.
- `POST /ai/analyze-image` — Multipart `file` + optional `context_note`. Returns visible fault findings + safety disclaimer.
- `POST /ai/analyze-audio` — Multipart `file` + optional `language_hint`. Returns transcript + structured review fields.
- `GET /chatbot/status` — Reports chatbot Gemini connectivity.
- `POST /chatbot/message` — JSON body `{ message, history?, language? }`. Returns `{ reply, available, provider, model, safety_alert, suggested_actions }`.

---

## Dashboards, Analytics & GIS

- `GET /dashboard/citizen` *(Auth required)* — Citizen KPIs, recent complaints, unread notification count.
- `GET /dashboard/official` *(Official / Admin)* — Division KPIs, P0 alerts, master incidents, assignable officials, ML status.
- `GET /dashboard/admin` *(Admin)* — System-wide counts, AI service status, ML status.
- `GET /analytics/overview` — Aggregate counts (used on landing page demonstration snapshot and admin charts).
- `GET /analytics/categories` *(Official / Admin)* — Counts grouped by category.
- `GET /analytics/sla` *(Official / Admin)* — SLA compliance breakdown by priority + ML status.
- `GET /analytics/ml-status` — Current ML artifact metadata.
- `GET /locations/complaints` — Plotted complaint coordinates (omits PII for public/non-owners).
- `GET /locations/divisions` — Electricity division coordinates.

---

## Notifications & Administration

- `GET /notifications` *(Auth required)*
- `PATCH /notifications/{id}/read` *(Auth required)*
- `POST /notifications/read-all` *(Auth required)*
- `GET /admin/users`, `POST /admin/users`, `PATCH /admin/users/{id}` *(Admin)*
- `GET /admin/divisions`, `POST /admin/divisions`, `PATCH /admin/divisions/{id}` *(Admin)*
- `GET /admin/settings`, `PUT /admin/settings/{key}` *(Admin)*
