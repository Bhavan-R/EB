"""Initialize database schema and optional PostGIS extensions/triggers."""
import logging

from sqlalchemy import text

from app.core.config import settings
from app.database.connection import Base, engine
import app.models  # noqa: F401  Ensure all models are registered on Base.metadata

logger = logging.getLogger(__name__)


POSTGIS_SETUP_SQL = [
    "CREATE EXTENSION IF NOT EXISTS postgis;",
    """
    ALTER TABLE electricity_divisions
    ADD COLUMN IF NOT EXISTS geom geography(Point, 4326);
    """,
    """
    ALTER TABLE complaints
    ADD COLUMN IF NOT EXISTS geom geography(Point, 4326);
    """,
    """
    CREATE INDEX IF NOT EXISTS ix_divisions_geom
    ON electricity_divisions USING GIST (geom);
    """,
    """
    CREATE INDEX IF NOT EXISTS ix_complaints_geom
    ON complaints USING GIST (geom);
    """,
    """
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
    """,
    """
    DROP TRIGGER IF EXISTS trg_divisions_sync_geom ON electricity_divisions;
    CREATE TRIGGER trg_divisions_sync_geom
    BEFORE INSERT OR UPDATE OF latitude, longitude ON electricity_divisions
    FOR EACH ROW EXECUTE FUNCTION bv_sync_geom_from_lat_lng();
    """,
    """
    DROP TRIGGER IF EXISTS trg_complaints_sync_geom ON complaints;
    CREATE TRIGGER trg_complaints_sync_geom
    BEFORE INSERT OR UPDATE OF latitude, longitude ON complaints
    FOR EACH ROW EXECUTE FUNCTION bv_sync_geom_from_lat_lng();
    """,
]


def init_db() -> None:
    """Create all relational tables and enable PostGIS geometry sync on PostgreSQL."""
    Base.metadata.create_all(bind=engine)
    if settings.is_postgres:
        try:
            with engine.begin() as conn:
                for stmt in POSTGIS_SETUP_SQL:
                    conn.execute(text(stmt))
            logger.info("PostGIS extension, spatial columns, indexes, and triggers verified.")
        except Exception as exc:
            logger.warning(
                "Could not initialize PostGIS extension automatically (%s). "
                "Spatial fallback queries using latitude/longitude will remain active.",
                exc,
            )


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    init_db()
    print("Database initialization complete.")
