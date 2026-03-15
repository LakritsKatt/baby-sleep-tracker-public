"""Tests for the sleep session lifecycle."""
from httpx import AsyncClient

from tests.conftest import auth_headers


async def _create_child(client: AsyncClient, headers: dict, name: str = "Test Baby") -> int:
    resp = await client.post("/children", json={"name": name}, headers=headers)
    assert resp.status_code == 201
    return resp.json()["id"]


async def test_start_session(client: AsyncClient):
    headers = await auth_headers(client, "start@example.com")
    child_id = await _create_child(client, headers)

    resp = await client.post(f"/children/{child_id}/sessions/start", headers=headers)
    assert resp.status_code == 201
    data = resp.json()
    assert data["active"] is True
    assert data["child_id"] == child_id


async def test_stop_session(client: AsyncClient):
    headers = await auth_headers(client, "stop@example.com")
    child_id = await _create_child(client, headers)

    await client.post(f"/children/{child_id}/sessions/start", headers=headers)
    resp = await client.post(f"/children/{child_id}/sessions/stop", headers=headers)
    assert resp.status_code == 200
    assert resp.json()["active"] is False


async def test_concurrent_session_conflict(client: AsyncClient):
    """Starting a second session via /sessions/start while one is active must return 409."""
    headers = await auth_headers(client, "conflict@example.com")
    child_id = await _create_child(client, headers)

    await client.post("/sessions/start", params={"child_id": child_id}, headers=headers)
    resp = await client.post("/sessions/start", params={"child_id": child_id}, headers=headers)
    assert resp.status_code == 409


async def test_reopen_session(client: AsyncClient):
    headers = await auth_headers(client, "reopen@example.com")
    child_id = await _create_child(client, headers)

    start_resp = await client.post(f"/children/{child_id}/sessions/start", headers=headers)
    session_id = start_resp.json()["id"]
    await client.post(f"/children/{child_id}/sessions/stop", headers=headers)

    resp = await client.patch(f"/sleep_sessions/{session_id}/reopen", headers=headers)
    assert resp.status_code == 204


async def test_reopen_blocked_when_another_active(client: AsyncClient):
    """Cannot reopen a closed session when another session for the same child is already open."""
    headers = await auth_headers(client, "reopen2@example.com")
    child_id = await _create_child(client, headers)

    # Create and close session 1
    start1 = await client.post(f"/children/{child_id}/sessions/start", headers=headers)
    session1_id = start1.json()["id"]
    await client.post(f"/children/{child_id}/sessions/stop", headers=headers)

    # Start session 2 (now open)
    await client.post(f"/children/{child_id}/sessions/start", headers=headers)

    # Attempt to reopen session 1 while session 2 is active — must fail
    resp = await client.patch(f"/sleep_sessions/{session1_id}/reopen", headers=headers)
    assert resp.status_code == 409


async def test_create_manual_session_invalid_times(client: AsyncClient):
    """end_at before start_at must be rejected."""
    headers = await auth_headers(client, "manual@example.com")
    child_id = await _create_child(client, headers)

    resp = await client.post(
        "/sessions",
        json={
            "child_id": child_id,
            "start_at": "2024-01-01T10:00:00+00:00",
            "end_at": "2024-01-01T09:00:00+00:00",  # before start_at
            "kind": "nap",
        },
        headers=headers,
    )
    assert resp.status_code == 422


async def test_session_isolation(client: AsyncClient):
    """User B cannot stop User A's session."""
    headers_a = await auth_headers(client, "sess_a@example.com")
    headers_b = await auth_headers(client, "sess_b@example.com")

    child_id_a = await _create_child(client, headers_a, "Alice's Baby")
    await client.post(f"/children/{child_id_a}/sessions/start", headers=headers_a)

    # User B tries to stop a session on a child they don't own
    resp = await client.post(f"/children/{child_id_a}/sessions/stop", headers=headers_b)
    assert resp.status_code == 404
