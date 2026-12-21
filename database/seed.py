"""Safe, idempotent development database seed script for BidyutVaani.

Run from the repository root or backend directory:
    python database/seed.py

NOTE: All seeded divisions, locations, complaints, and accounts are SAMPLE /
DEMONSTRATION DATA only. They are clearly flagged via `is_sample_data=True`,
`is_sample_location=True`, and `is_demo_account=True`.
Do NOT run with demo accounts enabled in production environments.
"""
import os
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
BACKEND_DIR = ROOT_DIR / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.config import settings
from app.core.security import hash_password
from app.database.connection import SessionLocal
from app.database.init_db import init_db
from app.models import (
    AppSetting,
    Complaint,
    ComplaintStatusHistory,
    ElectricityDivision,
    MasterIncident,
    Notification,
    OfficialRemark,
    User,
)

SAMPLE_DIVISIONS = [
    {
        "code": "BED-BBSR-1",
        "name": "Bhubaneswar Electrical Division I",
        "district": "Khordha",
        "circle": "Bhubaneswar Circle",
        "address": "Sample Division Office, Saheed Nagar, Bhubaneswar (Demo)",
        "contact_phone": "1912",
        "contact_email": "demo-bbsr1@example.invalid",
        "latitude": 20.2961,
        "longitude": 85.8245,
        "is_sample_location": True,
    },
    {
        "code": "CED-CTC-1",
        "name": "Cuttack City Electrical Division",
        "district": "Cuttack",
        "circle": "Cuttack Circle",
        "address": "Sample Division Office, Badambadi, Cuttack (Demo)",
        "contact_phone": "1912",
        "contact_email": "demo-ctc1@example.invalid",
        "latitude": 20.4625,
        "longitude": 85.8828,
        "is_sample_location": True,
    },
    {
        "code": "PED-PURI-1",
        "name": "Puri Electrical Division",
        "district": "Puri",
        "circle": "Puri Circle",
        "address": "Sample Division Office, Grand Road Area, Puri (Demo)",
        "contact_phone": "1912",
        "contact_email": "demo-puri1@example.invalid",
        "latitude": 19.8135,
        "longitude": 85.8312,
        "is_sample_location": True,
    },
    {
        "code": "BED-BAM-1",
        "name": "Berhampur Electrical Division",
        "district": "Ganjam",
        "circle": "Berhampur Circle",
        "address": "Sample Division Office, Courtpeta Area, Berhampur (Demo)",
        "contact_phone": "1912",
        "contact_email": "demo-bam1@example.invalid",
        "latitude": 19.3150,
        "longitude": 84.7941,
        "is_sample_location": True,
    },
    {
        "code": "SED-SBP-1",
        "name": "Sambalpur Electrical Division",
        "district": "Sambalpur",
        "circle": "Sambalpur Circle",
        "address": "Sample Division Office, Ainthapali Area, Sambalpur (Demo)",
        "contact_phone": "1912",
        "contact_email": "demo-sbp1@example.invalid",
        "latitude": 21.4669,
        "longitude": 83.9812,
        "is_sample_location": True,
    },
    {
        "code": "RED-RKL-1",
        "name": "Rourkela Electrical Division",
        "district": "Sundargarh",
        "circle": "Rourkela Circle",
        "address": "Sample Division Office, Civil Township Area, Rourkela (Demo)",
        "contact_phone": "1912",
        "contact_email": "demo-rkl1@example.invalid",
        "latitude": 22.2604,
        "longitude": 84.8536,
        "is_sample_location": True,
    },
]

DEMO_PASSWORD = os.getenv("DEMO_ACCOUNT_PASSWORD", "BidyutDemo@2026")


def seed() -> None:
    init_db()
    db = SessionLocal()
    try:
        # 1. Seed divisions
        div_map = {}
        for item in SAMPLE_DIVISIONS:
            existing = db.query(ElectricityDivision).filter_by(code=item["code"]).first()
            if not existing:
                existing = ElectricityDivision(**item)
                db.add(existing)
                db.flush()
            div_map[item["code"]] = existing

        # 2. Seed app settings
        default_settings = [
            ("sla_hours_p0", "2", "Target response SLA in hours for Priority 0 emergencies"),
            ("sla_hours_p1", "6", "Target resolution SLA in hours for Priority 1 critical faults"),
            ("sla_hours_p2", "18", "Target resolution SLA in hours for Priority 2 high priority faults"),
            ("sla_hours_p3", "48", "Target resolution SLA in hours for Priority 3 normal complaints"),
            ("duplicate_radius_meters", "500", "Spatial radius in meters for duplicate detection"),
            ("duplicate_window_hours", "24", "Time window in hours for duplicate detection"),
            ("emergency_helpline", "1912", "State electricity grievance helpline (verify locally)"),
        ]
        for key, value, desc in default_settings:
            if not db.query(AppSetting).filter_by(key=key).first():
                db.add(AppSetting(key=key, value=value, description=desc))

        # 3. Seed demo users (only if allowed by environment)
        if not settings.ALLOW_SEED_DEMO_ACCOUNTS:
            db.commit()
            print("Divisions and settings seeded. Demo accounts skipped (ALLOW_SEED_DEMO_ACCOUNTS=false).")
            return

        users_spec = [
            {
                "full_name": "System Administrator (Demo)",
                "email": "admin@bidyutvaani.demo",
                "phone": "9000000001",
                "role": "admin",
                "district": "Khordha",
                "division_id": None,
            },
            {
                "full_name": "Rajesh Mohanty (Official Demo)",
                "email": "official.bbsr@bidyutvaani.demo",
                "phone": "9000000002",
                "role": "official",
                "district": "Khordha",
                "division_id": div_map["BED-BBSR-1"].id,
            },
            {
                "full_name": "Sujata Panda (Official Demo)",
                "email": "official.ctc@bidyutvaani.demo",
                "phone": "9000000003",
                "role": "official",
                "district": "Cuttack",
                "division_id": div_map["CED-CTC-1"].id,
            },
            {
                "full_name": "Ananya Behera (Citizen Demo)",
                "email": "citizen@bidyutvaani.demo",
                "phone": "9000000004",
                "role": "citizen",
                "consumer_number": "DEMO-CONS-10482",
                "district": "Khordha",
                "division_id": div_map["BED-BBSR-1"].id,
            },
        ]

        user_map = {}
        pw_hash = hash_password(DEMO_PASSWORD)
        for u in users_spec:
            existing = db.query(User).filter_by(email=u["email"]).first()
            if not existing:
                existing = User(
                    **u,
                    password_hash=pw_hash,
                    is_active=True,
                    is_demo_account=True,
                )
                db.add(existing)
                db.flush()
            user_map[u["email"]] = existing

        # 4. Seed sample master incident & complaints if none exist yet
        if db.query(Complaint).count() == 0:
            now = datetime.now(timezone.utc)
            citizen = user_map["citizen@bidyutvaani.demo"]
            official_bbsr = user_map["official.bbsr@bidyutvaani.demo"]
            official_ctc = user_map["official.ctc@bidyutvaani.demo"]

            incident = MasterIncident(
                incident_code="INC-DEMO-0001",
                title="[Sample] Saheed Nagar Feeder / DTR Outage Cluster",
                category="Transformer failure",
                district="Khordha",
                division_id=div_map["BED-BBSR-1"].id,
                dtr_identifier="DTR-DEMO-SN04",
                center_latitude=20.2945,
                center_longitude=85.8452,
                priority=1,
                status="In Progress",
                complaint_count=2,
                summary="Two nearby sample complaints linked to the same demonstration transformer ID.",
            )
            db.add(incident)
            db.flush()

            sample_complaints = [
                {
                    "reference_number": "BV-2026-DEMO01",
                    "user_id": citizen.id,
                    "consumer_name": citizen.full_name,
                    "consumer_number": citizen.consumer_number,
                    "phone": "9000000004",
                    "category": "Exposed live wire",
                    "description": "[Sample Data] Low-hanging snapped overhead conductor near roadside market lane after evening winds. Residents kept back pending line inspection.",
                    "original_language": "en",
                    "district": "Khordha",
                    "division_id": div_map["BED-BBSR-1"].id,
                    "assigned_official_id": official_bbsr.id,
                    "location_text": "Saheed Nagar Lane 4 (Sample Location), Bhubaneswar",
                    "latitude": 20.2918,
                    "longitude": 85.8442,
                    "is_emergency": True,
                    "requires_human_verification": True,
                    "priority": 0,
                    "priority_reason": "Potential energized conductor hazard flagged for immediate human safety verification.",
                    "status": "In Progress",
                    "sla_due_at": now + timedelta(hours=1),
                    "sla_breached": False,
                    "created_at": now - timedelta(hours=1),
                },
                {
                    "reference_number": "BV-2026-DEMO02",
                    "user_id": citizen.id,
                    "consumer_name": citizen.full_name,
                    "consumer_number": citizen.consumer_number,
                    "phone": "9000000004",
                    "category": "Transformer failure",
                    "description": "[Sample Data] Sparks and loud humming sound reported from local distribution transformer followed by complete outage on the street.",
                    "original_language": "en",
                    "district": "Khordha",
                    "division_id": div_map["BED-BBSR-1"].id,
                    "assigned_official_id": official_bbsr.id,
                    "location_text": "Saheed Nagar Block B (Sample Location), Bhubaneswar",
                    "dtr_identifier": "DTR-DEMO-SN04",
                    "latitude": 20.2944,
                    "longitude": 85.8450,
                    "is_emergency": False,
                    "requires_human_verification": False,
                    "priority": 1,
                    "priority_reason": "Distribution transformer failure affecting multiple households.",
                    "status": "Assigned",
                    "master_incident_id": incident.id,
                    "duplicate_status": "unique",
                    "sla_due_at": now + timedelta(hours=4),
                    "sla_breached": False,
                    "created_at": now - timedelta(hours=2),
                },
                {
                    "reference_number": "BV-2026-DEMO03",
                    "user_id": None,
                    "consumer_name": "Prakash Nayak (Sample)",
                    "consumer_number": "DEMO-CONS-20811",
                    "phone": "9000000103",
                    "category": "Transformer failure",
                    "description": "[Sample Data] Power supply disconnected around Block B since evening; neighbors heard noise from the transformer enclosure.",
                    "original_language": "en",
                    "district": "Khordha",
                    "division_id": div_map["BED-BBSR-1"].id,
                    "assigned_official_id": official_bbsr.id,
                    "location_text": "Near Block B Park (Sample Location), Bhubaneswar",
                    "dtr_identifier": "DTR-DEMO-SN04",
                    "latitude": 20.2949,
                    "longitude": 85.8456,
                    "is_emergency": False,
                    "requires_human_verification": False,
                    "priority": 1,
                    "priority_reason": "Linked to existing DTR failure incident.",
                    "status": "Under Review",
                    "master_incident_id": incident.id,
                    "duplicate_status": "suspected_duplicate",
                    "duplicate_score": 0.82,
                    "sla_due_at": now + timedelta(hours=5),
                    "sla_breached": False,
                    "created_at": now - timedelta(hours=1, minutes=30),
                },
                {
                    "reference_number": "BV-2026-DEMO04",
                    "user_id": citizen.id,
                    "consumer_name": citizen.full_name,
                    "consumer_number": citizen.consumer_number,
                    "phone": "9000000004",
                    "category": "Voltage fluctuation",
                    "description": "[Sample Data] Repeated voltage drops during peak evening hours causing appliances to trip.",
                    "original_language": "en",
                    "district": "Khordha",
                    "division_id": div_map["BED-BBSR-1"].id,
                    "assigned_official_id": official_bbsr.id,
                    "location_text": "Jaydev Vihar (Sample Location), Bhubaneswar",
                    "latitude": 20.3012,
                    "longitude": 85.8221,
                    "is_emergency": False,
                    "requires_human_verification": False,
                    "priority": 3,
                    "priority_reason": "Standard power quality complaint.",
                    "status": "Resolved",
                    "sla_due_at": now - timedelta(hours=6),
                    "resolved_at": now - timedelta(hours=12),
                    "sla_breached": False,
                    "created_at": now - timedelta(days=2),
                },
                {
                    "reference_number": "BV-2026-DEMO05",
                    "user_id": None,
                    "consumer_name": "Debasis Jena (Sample)",
                    "consumer_number": "DEMO-CONS-30415",
                    "phone": "9000000105",
                    "category": "Fallen tree on electrical lines",
                    "description": "[Sample Data] Tree branch leaning across overhead LT line after strong gust.",
                    "original_language": "en",
                    "district": "Cuttack",
                    "division_id": div_map["CED-CTC-1"].id,
                    "assigned_official_id": official_ctc.id,
                    "location_text": "Link Road Area (Sample Location), Cuttack",
                    "latitude": 20.4530,
                    "longitude": 85.8872,
                    "is_emergency": True,
                    "requires_human_verification": True,
                    "priority": 1,
                    "priority_reason": "Vegetation contact on overhead line poses safety and outage risk.",
                    "status": "Assigned",
                    "sla_due_at": now - timedelta(hours=2),
                    "sla_breached": True,
                    "created_at": now - timedelta(hours=10),
                },
                {
                    "reference_number": "BV-2026-DEMO06",
                    "user_id": None,
                    "consumer_name": "Meera Das (Sample)",
                    "consumer_number": "DEMO-CONS-40902",
                    "phone": "9000000106",
                    "category": "Power outage",
                    "description": "[Sample Data] ଆମ ଅଞ୍ଚଳରେ ସକାଳୁ ବିଦ୍ୟୁତ୍ ନାହିଁ। (Odia sample: No electricity in our locality since morning.)",
                    "original_language": "or",
                    "translated_description": "No electricity in our locality since morning.",
                    "district": "Puri",
                    "division_id": div_map["PED-PURI-1"].id,
                    "location_text": "Chakra Tirtha Road Area (Sample Location), Puri",
                    "latitude": 19.8056,
                    "longitude": 85.8470,
                    "is_emergency": False,
                    "requires_human_verification": False,
                    "priority": 2,
                    "priority_reason": "Prolonged residential outage.",
                    "status": "Submitted",
                    "sla_due_at": now + timedelta(hours=14),
                    "sla_breached": False,
                    "created_at": now - timedelta(hours=4),
                },
                {
                    "reference_number": "BV-2026-DEMO07",
                    "user_id": None,
                    "consumer_name": "Subhashree Sahoo (Sample)",
                    "consumer_number": "DEMO-CONS-50112",
                    "phone": "9000000107",
                    "category": "Broken electricity pole",
                    "description": "[Sample Data] Leaning concrete pole near roadside culvert showing visible cracks.",
                    "original_language": "en",
                    "district": "Ganjam",
                    "division_id": div_map["BED-BAM-1"].id,
                    "location_text": "Courtpeta Road (Sample Location), Berhampur",
                    "latitude": 19.3189,
                    "longitude": 84.7995,
                    "is_emergency": False,
                    "requires_human_verification": True,
                    "priority": 1,
                    "priority_reason": "Structural pole damage requires rapid field inspection.",
                    "status": "Under Review",
                    "sla_due_at": now + timedelta(hours=3),
                    "sla_breached": False,
                    "created_at": now - timedelta(hours=3),
                },
                {
                    "reference_number": "BV-2026-DEMO08",
                    "user_id": None,
                    "consumer_name": "Bikash Tripathy (Sample)",
                    "consumer_number": "DEMO-CONS-60218",
                    "phone": "9000000108",
                    "category": "Damaged electrical equipment",
                    "description": "[Sample Data] Corroded distribution feeder pillar box door unable to close properly.",
                    "original_language": "en",
                    "district": "Sambalpur",
                    "division_id": div_map["SED-SBP-1"].id,
                    "location_text": "Ainthapali Chowk (Sample Location), Sambalpur",
                    "latitude": 21.4712,
                    "longitude": 83.9901,
                    "is_emergency": False,
                    "requires_human_verification": False,
                    "priority": 2,
                    "priority_reason": "Exposed equipment enclosure requires maintenance.",
                    "status": "Closed",
                    "sla_due_at": now - timedelta(days=1),
                    "resolved_at": now - timedelta(days=2),
                    "closed_at": now - timedelta(days=1, hours=12),
                    "sla_breached": False,
                    "created_at": now - timedelta(days=3),
                },
            ]

            for sc in sample_complaints:
                complaint = Complaint(**sc, is_sample_data=True)
                db.add(complaint)
                db.flush()

                db.add(
                    ComplaintStatusHistory(
                        complaint_id=complaint.id,
                        changed_by_name="System Seed (Demo)",
                        old_status=None,
                        new_status="Submitted",
                        note="Sample grievance created for platform demonstration.",
                        created_at=complaint.created_at,
                    )
                )
                if complaint.status != "Submitted":
                    db.add(
                        ComplaintStatusHistory(
                            complaint_id=complaint.id,
                            changed_by_id=official_bbsr.id,
                            changed_by_name=official_bbsr.full_name,
                            old_status="Submitted",
                            new_status=complaint.status,
                            note="Updated in sample workflow dataset.",
                            created_at=complaint.created_at + timedelta(minutes=25),
                        )
                    )

                if complaint.reference_number == "BV-2026-DEMO01":
                    db.add(
                        OfficialRemark(
                            complaint_id=complaint.id,
                            author_id=official_bbsr.id,
                            author_name=official_bbsr.full_name,
                            author_role="official",
                            remark="[Sample] Emergency maintenance crew dispatched for isolation and on-site verification.",
                            is_internal=False,
                        )
                    )
                    db.add(
                        Notification(
                            user_id=citizen.id,
                            complaint_id=complaint.id,
                            title="Emergency Safety Verification Active",
                            message=f"Complaint {complaint.reference_number} is flagged Priority 0 and assigned for human safety inspection.",
                            severity="critical",
                            is_read=False,
                        )
                    )
                    db.add(
                        Notification(
                            user_id=official_bbsr.id,
                            complaint_id=complaint.id,
                            title="Priority 0 Alert: Exposed Wire Report",
                            message=f"{complaint.reference_number} requires immediate field verification in Saheed Nagar.",
                            severity="critical",
                            is_read=False,
                        )
                    )

        db.commit()
        print("BidyutVaani seed completed successfully.")
        print("Development-only demo accounts (password from DEMO_ACCOUNT_PASSWORD or default 'BidyutDemo@2026'):")
        print("  Admin:    admin@bidyutvaani.demo")
        print("  Official: official.bbsr@bidyutvaani.demo")
        print("  Official: official.ctc@bidyutvaani.demo")
        print("  Citizen:  citizen@bidyutvaani.demo")
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed()
