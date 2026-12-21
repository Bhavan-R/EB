-- =============================================================================
-- BidyutVaani PostgreSQL + PostGIS Schema
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS postgis;

-- 1. Electricity Divisions
CREATE TABLE IF NOT EXISTS electricity_divisions (
    id SERIAL PRIMARY KEY,
    code VARCHAR(32) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    district VARCHAR(100) NOT NULL,
    circle VARCHAR(100),
    address TEXT,
    contact_phone VARCHAR(32),
    contact_email VARCHAR(150),
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    geom GEOGRAPHY(Point, 4326),
    is_sample_location BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_divisions_district ON electricity_divisions (district);
CREATE INDEX IF NOT EXISTS ix_divisions_geom ON electricity_divisions USING GIST (geom);

-- 2. Users (citizens, officials, admins)
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    phone VARCHAR(20),
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'citizen' CHECK (role IN ('citizen', 'official', 'admin')),
    consumer_number VARCHAR(64),
    district VARCHAR(100),
    division_id INTEGER REFERENCES electricity_divisions(id) ON DELETE SET NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_demo_account BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_users_role ON users (role);
CREATE INDEX IF NOT EXISTS ix_users_division_id ON users (division_id);

-- 3. Master Incidents (duplicate complaint grouping)
CREATE TABLE IF NOT EXISTS master_incidents (
    id SERIAL PRIMARY KEY,
    incident_code VARCHAR(40) NOT NULL UNIQUE,
    title VARCHAR(255) NOT NULL,
    category VARCHAR(80) NOT NULL,
    district VARCHAR(100),
    division_id INTEGER REFERENCES electricity_divisions(id) ON DELETE SET NULL,
    dtr_identifier VARCHAR(80),
    center_latitude DOUBLE PRECISION,
    center_longitude DOUBLE PRECISION,
    priority INTEGER NOT NULL DEFAULT 3 CHECK (priority IN (0, 1, 2, 3)),
    status VARCHAR(30) NOT NULL DEFAULT 'Open',
    complaint_count INTEGER NOT NULL DEFAULT 1,
    summary TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Complaints
CREATE TABLE IF NOT EXISTS complaints (
    id SERIAL PRIMARY KEY,
    reference_number VARCHAR(40) NOT NULL UNIQUE,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    consumer_name VARCHAR(150) NOT NULL,
    consumer_number VARCHAR(64),
    phone VARCHAR(20) NOT NULL,
    category VARCHAR(80) NOT NULL,
    description TEXT NOT NULL,
    original_language VARCHAR(40) DEFAULT 'en',
    translated_description TEXT,
    district VARCHAR(100) NOT NULL,
    division_id INTEGER REFERENCES electricity_divisions(id) ON DELETE SET NULL,
    assigned_official_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    location_text TEXT NOT NULL,
    dtr_identifier VARCHAR(80),
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    geom GEOGRAPHY(Point, 4326),
    is_sample_data BOOLEAN NOT NULL DEFAULT FALSE,
    is_emergency BOOLEAN NOT NULL DEFAULT FALSE,
    requires_human_verification BOOLEAN NOT NULL DEFAULT FALSE,
    priority INTEGER NOT NULL DEFAULT 3 CHECK (priority IN (0, 1, 2, 3)),
    priority_reason TEXT,
    status VARCHAR(30) NOT NULL DEFAULT 'Submitted' CHECK (
        status IN ('Submitted','Under Review','Assigned','In Progress','Resolved','Closed','Rejected')
    ),
    rejection_reason TEXT,
    master_incident_id INTEGER REFERENCES master_incidents(id) ON DELETE SET NULL,
    duplicate_status VARCHAR(30) NOT NULL DEFAULT 'unique' CHECK (
        duplicate_status IN ('unique','suspected_duplicate','confirmed_duplicate')
    ),
    duplicate_score DOUBLE PRECISION,
    sla_due_at TIMESTAMPTZ,
    resolved_at TIMESTAMPTZ,
    closed_at TIMESTAMPTZ,
    sla_breached BOOLEAN NOT NULL DEFAULT FALSE,
    predicted_restoration_hours DOUBLE PRECISION,
    sla_breach_risk DOUBLE PRECISION,
    ml_prediction_meta JSONB,
    ai_analysis JSONB,
    ai_image_analysis JSONB,
    ai_audio_transcript TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_complaints_district_status ON complaints (district, status);
CREATE INDEX IF NOT EXISTS ix_complaints_division_priority ON complaints (division_id, priority);
CREATE INDEX IF NOT EXISTS ix_complaints_lat_lng ON complaints (latitude, longitude);
CREATE INDEX IF NOT EXISTS ix_complaints_geom ON complaints USING GIST (geom);

-- 5. Complaint Attachments
CREATE TABLE IF NOT EXISTS complaint_attachments (
    id SERIAL PRIMARY KEY,
    complaint_id INTEGER NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
    file_type VARCHAR(20) NOT NULL CHECK (file_type IN ('image', 'audio', 'document')),
    original_filename VARCHAR(255) NOT NULL,
    stored_filename VARCHAR(255) NOT NULL UNIQUE,
    file_path VARCHAR(500) NOT NULL,
    mime_type VARCHAR(120) NOT NULL,
    file_size_bytes INTEGER NOT NULL,
    ai_metadata JSONB,
    uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Complaint Status History
CREATE TABLE IF NOT EXISTS complaint_status_history (
    id SERIAL PRIMARY KEY,
    complaint_id INTEGER NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
    changed_by_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    changed_by_name VARCHAR(150),
    old_status VARCHAR(30),
    new_status VARCHAR(30) NOT NULL,
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Official Remarks
CREATE TABLE IF NOT EXISTS official_remarks (
    id SERIAL PRIMARY KEY,
    complaint_id INTEGER NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
    author_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    author_name VARCHAR(150) NOT NULL,
    author_role VARCHAR(20) NOT NULL,
    remark TEXT NOT NULL,
    is_internal BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Notifications
CREATE TABLE IF NOT EXISTS notifications (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    complaint_id INTEGER REFERENCES complaints(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    severity VARCHAR(20) NOT NULL DEFAULT 'info',
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Application Settings
CREATE TABLE IF NOT EXISTS app_settings (
    key VARCHAR(100) PRIMARY KEY,
    value TEXT NOT NULL,
    description TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Spatial trigger to keep geography column synced from latitude/longitude
CREATE OR REPLACE FUNCTION bv_sync_geom_from_lat_lng()
RETURNS trigger AS $$
BEGIN
  IF NEW.latitude IS NOT NULL AND NEW.longitude IS NOT NULL THEN
    NEW.geom := ST_SetSRID(ST_MakePoint(NEW.longitude, NEW.latitude), 4326)::geography;
  ELSE
    NEW.geom := NULL;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_divisions_sync_geom ON electricity_divisions;
CREATE TRIGGER trg_divisions_sync_geom
BEFORE INSERT OR UPDATE OF latitude, longitude ON electricity_divisions
FOR EACH ROW EXECUTE FUNCTION bv_sync_geom_from_lat_lng();

DROP TRIGGER IF EXISTS trg_complaints_sync_geom ON complaints;
CREATE TRIGGER trg_complaints_sync_geom
BEFORE INSERT OR UPDATE OF latitude, longitude ON complaints
FOR EACH ROW EXECUTE FUNCTION bv_sync_geom_from_lat_lng();
