"""Tests for authentication endpoints: register, login, and JWT-protected routes."""
import pytest
from httpx import AsyncClient

from tests.conftest import auth_headers


async def test_register_success(client: AsyncClient):
    resp = await client.post(
        "/auth/register", json={"email": "new@example.com", "password": "password123"}
    )
    assert resp.status_code == 200
    data = resp.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"


async def test_register_duplicate_email(client: AsyncClient):
    payload = {"email": "dup@example.com", "password": "password123"}
    await client.post("/auth/register", json=payload)
    resp = await client.post("/auth/register", json=payload)
    assert resp.status_code == 400
    # Must not reveal that the email is already taken (email enumeration)
    assert resp.json()["detail"] != "Email already registered"


async def test_register_short_password(client: AsyncClient):
    resp = await client.post(
        "/auth/register", json={"email": "short@example.com", "password": "1234567"}
    )
    assert resp.status_code == 422


async def test_login_success(client: AsyncClient):
    await client.post(
        "/auth/register", json={"email": "login@example.com", "password": "password123"}
    )
    resp = await client.post(
        "/auth/login", data={"username": "login@example.com", "password": "password123"}
    )
    assert resp.status_code == 200
    assert "access_token" in resp.json()


async def test_login_wrong_password(client: AsyncClient):
    await client.post(
        "/auth/register", json={"email": "login2@example.com", "password": "password123"}
    )
    resp = await client.post(
        "/auth/login", data={"username": "login2@example.com", "password": "wrongpassword"}
    )
    assert resp.status_code == 401


async def test_login_unknown_email(client: AsyncClient):
    resp = await client.post(
        "/auth/login", data={"username": "nobody@example.com", "password": "password123"}
    )
    assert resp.status_code == 401


async def test_protected_route_no_token(client: AsyncClient):
    resp = await client.get("/children")
    assert resp.status_code == 401


async def test_protected_route_bad_token(client: AsyncClient):
    resp = await client.get(
        "/children", headers={"Authorization": "Bearer this.is.not.valid"}
    )
    assert resp.status_code == 401
