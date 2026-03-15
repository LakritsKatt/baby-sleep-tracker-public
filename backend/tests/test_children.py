"""Tests for child management and multi-user data isolation."""
from httpx import AsyncClient

from tests.conftest import auth_headers


async def test_create_child(client: AsyncClient):
    headers = await auth_headers(client, "alice@example.com")
    resp = await client.post("/children", json={"name": "Baby Alice"}, headers=headers)
    assert resp.status_code == 201
    data = resp.json()
    assert data["name"] == "Baby Alice"
    assert "id" in data


async def test_list_children_only_own(client: AsyncClient):
    """User A must not see User B's children."""
    headers_a = await auth_headers(client, "usera@example.com")
    headers_b = await auth_headers(client, "userb@example.com")

    await client.post("/children", json={"name": "Alice's Baby"}, headers=headers_a)
    await client.post("/children", json={"name": "Bob's Baby"}, headers=headers_b)

    resp_a = await client.get("/children", headers=headers_a)
    assert resp_a.status_code == 200
    names_a = [c["name"] for c in resp_a.json()]
    assert "Alice's Baby" in names_a
    assert "Bob's Baby" not in names_a


async def test_get_child_wrong_user_returns_404(client: AsyncClient):
    """Accessing another user's child must return 404 (not 403) to avoid leaking existence."""
    headers_a = await auth_headers(client, "owner@example.com")
    headers_b = await auth_headers(client, "other@example.com")

    create_resp = await client.post(
        "/children", json={"name": "Owner's Baby"}, headers=headers_a
    )
    child_id = create_resp.json()["id"]

    resp = await client.get(f"/children/{child_id}", headers=headers_b)
    assert resp.status_code == 404


async def test_delete_child_wrong_user_returns_404(client: AsyncClient):
    headers_a = await auth_headers(client, "del_owner@example.com")
    headers_b = await auth_headers(client, "del_other@example.com")

    create_resp = await client.post(
        "/children", json={"name": "Owner's Baby"}, headers=headers_a
    )
    child_id = create_resp.json()["id"]

    resp = await client.delete(f"/children/{child_id}", headers=headers_b)
    assert resp.status_code == 404
