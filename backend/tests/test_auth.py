from tests.conftest import auth_header


def test_health_check(client):
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["gemini_configured"] is False


def test_register_and_login_citizen(client):
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "New Consumer",
            "email": "new.consumer@test.local",
            "phone": "9876543210",
            "password": "StrongPassword!1",
            "district": "Khordha",
        },
    )
    assert reg.status_code == 201
    data = reg.json()
    assert data["user"]["role"] == "citizen"
    assert "access_token" in data

    # Duplicate email rejected
    dup = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Dup Consumer",
            "email": "new.consumer@test.local",
            "password": "StrongPassword!1",
        },
    )
    assert dup.status_code == 409

    # /me returns profile
    me = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {data['access_token']}"})
    assert me.status_code == 200
    assert me.json()["email"] == "new.consumer@test.local"


def test_login_invalid_credentials(client):
    res = client.post("/api/v1/auth/login", json={"email": "citizen.a@test.local", "password": "wrong"})
    assert res.status_code == 401


def test_rbac_blocks_citizen_from_admin_and_official(client):
    headers = auth_header(client, "citizen.a@test.local")
    assert client.get("/api/v1/dashboard/official", headers=headers).status_code == 403
    assert client.get("/api/v1/dashboard/admin", headers=headers).status_code == 403
    assert client.get("/api/v1/admin/users", headers=headers).status_code == 403
