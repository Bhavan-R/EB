from tests.conftest import auth_header


def test_ai_status_and_chatbot_fallback(client):
    st = client.get("/api/v1/ai/status")
    assert st.status_code == 200
    assert st.json()["available"] is False

    chat = client.post(
        "/api/v1/chatbot/message",
        json={"message": "There is a sparking live wire on the street!"},
    )
    assert chat.status_code == 200
    body = chat.json()
    assert body["safety_alert"] is True
    assert "1912" in body["reply"]

    analyze = client.post(
        "/api/v1/ai/analyze-complaint",
        json={"text": "No power near station road since morning, transformer sparking"},
    )
    assert analyze.status_code == 200
    assert analyze.json()["suggested_priority"] == 0


def test_dashboards_analytics_and_locations(client):
    cit = auth_header(client, "citizen.a@test.local")
    off = auth_header(client, "official@test.local")
    adm = auth_header(client, "admin@test.local")

    assert client.get("/api/v1/dashboard/citizen", headers=cit).status_code == 200
    assert client.get("/api/v1/dashboard/official", headers=off).status_code == 200
    assert client.get("/api/v1/dashboard/admin", headers=adm).status_code == 200

    assert client.get("/api/v1/analytics/overview").status_code == 200
    assert client.get("/api/v1/analytics/sla", headers=off).status_code == 200
    assert client.get("/api/v1/analytics/categories", headers=off).status_code == 200

    loc_c = client.get("/api/v1/locations/complaints")
    loc_d = client.get("/api/v1/locations/divisions")
    assert loc_c.status_code == 200
    assert loc_d.status_code == 200
    assert len(loc_d.json()["items"]) >= 2
