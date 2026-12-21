"""GIS queries using PostGIS on PostgreSQL and Haversine fallback on SQLite."""
from datetime import datetime
from typing import List, Tuple

from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.complaint import Complaint
from app.utils.geo import haversine_meters


def find_nearby_complaints(
    db: Session,
    latitude: float,
    longitude: float,
    radius_meters: float,
    since_dt: datetime,
    exclude_complaint_id: int | None = None,
) -> List[Tuple[Complaint, float]]:
    """Return list of (Complaint, distance_meters) within `radius_meters` since `since_dt`."""
    results: List[Tuple[Complaint, float]] = []

    if settings.is_postgres:
        try:
            sql = text(
                """
                SELECT id, ST_Distance(
                    geom,
                    ST_SetSRID(ST_MakePoint(:lon, :lat), 4326)::geography
                ) AS dist_m
                FROM complaints
                WHERE geom IS NOT NULL
                  AND created_at >= :since_dt
                  AND ST_DWithin(
                        geom,
                        ST_SetSRID(ST_MakePoint(:lon, :lat), 4326)::geography,
                        :radius_m
                  )
                ORDER BY dist_m ASC
                """
            )
            rows = db.execute(
                sql,
                {"lat": latitude, "lon": longitude, "radius_m": radius_meters, "since_dt": since_dt},
            ).fetchall()
            ids = [r[0] for r in rows if r[0] != exclude_complaint_id]
            dist_map = {r[0]: float(r[1]) for r in rows}
            if not ids:
                return []
            complaints = db.query(Complaint).filter(Complaint.id.in_(ids)).all()
            for c in complaints:
                results.append((c, dist_map.get(c.id, 0.0)))
            results.sort(key=lambda item: item[1])
            return results
        except Exception:
            # Fall back to Python Haversine if PostGIS extension isn't active on the DB instance
            pass

    candidates = (
        db.query(Complaint)
        .filter(
            Complaint.latitude.isnot(None),
            Complaint.longitude.isnot(None),
            Complaint.created_at >= since_dt,
        )
        .all()
    )
    for c in candidates:
        if exclude_complaint_id and c.id == exclude_complaint_id:
            continue
        dist = haversine_meters(latitude, longitude, c.latitude, c.longitude)
        if dist <= radius_meters:
            results.append((c, dist))
    results.sort(key=lambda item: item[1])
    return results
