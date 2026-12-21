import io
from tests.conftest import auth_header


def test_complaint_lifecycle_and_safety_gate(client):
    cit_a = auth_header(client, "citizen.a@test.local")
    cit_b = auth_header(client, "citizen.b@test.local")
    official = auth_header(client, "official@test.local")

    # Citizen A submits Priority 0 exposed wire complaint
    create_res = client.post(
        "/api/v1/complaints",
        headers=cit_a,
        json={
            "consumer_name": "Test Citizen A",
            "phone": "9111111111",
            "category": "Exposed live wire",
            "description": "Snapped live wire hanging near the main lane gate.",
            "district": "Khordha",
            "location_text": "Saheed Nagar Gate 2",
            "latitude": 20.2950,
            "longitude": 85.8440,
            "is_emergency": True,
        },
    )
    assert create_res.status_code == 201, create_res.text
    complaint = create_res.json()
    cid = complaint["id"]
    ref = complaint["reference_number"]
    assert complaint["priority"] == 0
    assert complaint["requires_human_verification"] is True
    assert ref.startswith("BV-")

    # Citizen B cannot access Citizen A's complaint
    forbidden = client.get(f"/api/v1/complaints/{cid}", headers=cit_b)
    assert forbidden.status_code == 403

    # Public tracking endpoint works without exposing phone
    track = client.get(f"/api/v1/complaints/track/{ref}")
    assert track.status_code == 200
    assert "phone" not in track.json()

    # Upload an image attachment
    img_bytes = io.BytesIO(b"\x89PNG\r\n\x1a\n" + b"\x00" * 64)
    upload = client.post(
        f"/api/v1/complaints/{cid}/attachments?file_type=image&analyze=false",
        headers=cit_a,
        files={"file": ("pole.png", img_bytes, "image/png")},
    )
    assert upload.status_code == 201

    # Official tries to resolve P0 without human safety verification -> blocked!
    client.patch(f"/api/v1/complaints/{cid}/status", headers=official, json={"status": "Assigned"})
    bad_resolve = client.patch(
        f"/api/v1/complaints/{cid}/status",
        headers=official,
        json={"status": "Resolved", "human_safety_verified": False},
    )
    assert bad_resolve.status_code == 400

    # Official resolves WITH human safety verification -> allowed
    ok_resolve = client.patch(
        f"/api/v1/complaints/{cid}/status",
        headers=official,
        json={"status": "Resolved", "human_safety_verified": True, "note": "Isolated and repaired."},
    )
    assert ok_resolve.status_code == 200
    assert ok_resolve.json()["status"] == "Resolved"

    # Official adds remark
    rem = client.post(
        f"/api/v1/complaints/{cid}/remarks",
        headers=official,
        json={"remark": "Line energized after safety test.", "is_internal": False},
    )
    assert rem.status_code == 201


def test_duplicate_detection_groups_without_deleting(client):
    cit_a = auth_header(client, "citizen.a@test.local")
    cit_b = auth_header(client, "citizen.b@test.local")

    payload_base = {
        "category": "Transformer failure",
        "description": "Distribution transformer sparked loudly and power went out near market chowk.",
        "district": "Khordha",
        "location_text": "Market Chowk Block A",
        "dtr_identifier": "DTR-PYTEST-99",
        "latitude": 20.3001,
        "longitude": 85.8301,
    }
    r1 = client.post(
        "/api/v1/complaints",
        headers=cit_a,
        json={**payload_base, "consumer_name": "Citizen A", "phone": "9111111111"},
    )
    r2 = client.post(
        "/api/v1/complaints",
        headers=cit_b,
        json={**payload_base, "consumer_name": "Citizen B", "phone": "9222222222", "latitude": 20.3003, "longitude": 85.8302},
    )
    assert r1.status_code == 201
    assert r2.status_code == 201
    c1, c2 = r1.json(), r2.json()
    assert c2["duplicate_status"] == "suspected_duplicate"
    assert c2["master_incident"] is not None
    # Both reports preserved!
    assert c1["id"] != c2["id"]
