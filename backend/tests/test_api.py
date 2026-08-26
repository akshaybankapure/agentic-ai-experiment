import pytest
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)


def test_api_health():
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "ok"
    assert data["service"] == "student-enrollment-assistant"


def test_api_chat_flow():
    res = client.post(
        "/api/v1/chat",
        json={"message": "Hi, what programs do you offer in computer science?"}
    )
    assert res.status_code == 200
    data = res.json()
    assert "session_id" in data
    assert "message" in data
    assert len(data["trace"]) > 0


def test_api_chat_empty_validation():
    res = client.post(
        "/api/v1/chat",
        json={"message": "   "}
    )
    assert res.status_code == 400


def test_api_session_lifecycle():
    # Create session
    create_res = client.post("/api/v1/sessions")
    assert create_res.status_code == 200
    sid = create_res.json()["session_id"]

    # Get session
    get_res = client.get(f"/api/v1/sessions/{sid}")
    assert get_res.status_code == 200
    assert get_res.json()["session_id"] == sid

    # Delete session
    del_res = client.delete(f"/api/v1/sessions/{sid}")
    assert del_res.status_code == 200
    assert del_res.json()["status"] == "success"
