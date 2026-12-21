import os
import sys
from pathlib import Path

os.environ["ENVIRONMENT"] = "testing"
os.environ["DATABASE_URL"] = "sqlite:///./test_bidyutvaani.db"
os.environ["SECRET_KEY"] = "test-secret-key-for-pytest-only-not-for-production-32chars"
os.environ["GEMINI_API_KEY"] = ""

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

import pytest
from fastapi.testclient import TestClient

from app.core.security import hash_password
from app.database.connection import Base, SessionLocal, engine
from app.main import app
from app.models import ElectricityDivision, User


@pytest.fixture(scope="session", autouse=True)
def setup_test_db():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        div1 = ElectricityDivision(
            code="TEST-BBSR-1",
            name="Test Bhubaneswar Division",
            district="Khordha",
            latitude=20.2961,
            longitude=85.8245,
            is_sample_location=True,
        )
        div2 = ElectricityDivision(
            code="TEST-CTC-1",
            name="Test Cuttack Division",
            district="Cuttack",
            latitude=20.4625,
            longitude=85.8828,
            is_sample_location=True,
        )
        db.add_all([div1, div2])
        db.flush()

        pw = hash_password("TestPass@123")
        db.add_all(
            [
                User(
                    full_name="Test Admin",
                    email="admin@test.local",
                    password_hash=pw,
                    role="admin",
                    district="Khordha",
                ),
                User(
                    full_name="Test Official BBSR",
                    email="official@test.local",
                    password_hash=pw,
                    role="official",
                    district="Khordha",
                    division_id=div1.id,
                ),
                User(
                    full_name="Test Citizen A",
                    email="citizen.a@test.local",
                    password_hash=pw,
                    role="citizen",
                    district="Khordha",
                    phone="9111111111",
                ),
                User(
                    full_name="Test Citizen B",
                    email="citizen.b@test.local",
                    password_hash=pw,
                    role="citizen",
                    district="Cuttack",
                    phone="9222222222",
                ),
            ]
        )
        db.commit()
    finally:
        db.close()

    yield

    Base.metadata.drop_all(bind=engine)
    test_db_file = Path("./test_bidyutvaani.db")
    if test_db_file.exists():
        try:
            test_db_file.unlink()
        except OSError:
            pass


@pytest.fixture()
def client():
    with TestClient(app) as c:
        yield c


def auth_header(client: TestClient, email: str, password: str = "TestPass@123") -> dict:
    resp = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200, resp.text
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}
