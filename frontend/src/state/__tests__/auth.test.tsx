// Tests for the AuthProvider context: token storage, login, logout, and initial state.
import { renderHook, act } from "@testing-library/react";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { AuthProvider, useAuth } from "../auth";

const TOKEN_KEY = "auth_token";
const FAKE_TOKEN = "header.payload.signature";

function wrapper({ children }: { children: React.ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>;
}

beforeEach(() => localStorage.clear());
afterEach(() => localStorage.clear());

describe("AuthProvider", () => {
  it("login() stores the token in localStorage and sets isAuthenticated", () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(result.current.isAuthenticated).toBe(false);

    act(() => result.current.login(FAKE_TOKEN));

    expect(localStorage.getItem(TOKEN_KEY)).toBe(FAKE_TOKEN);
    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.token).toBe(FAKE_TOKEN);
  });

  it("logout() removes the token from localStorage and clears isAuthenticated", () => {
    localStorage.setItem(TOKEN_KEY, FAKE_TOKEN);
    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(result.current.isAuthenticated).toBe(true);

    act(() => result.current.logout());

    expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.token).toBeNull();
  });

  it("initialises from a pre-existing token in localStorage", () => {
    localStorage.setItem(TOKEN_KEY, FAKE_TOKEN);
    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.token).toBe(FAKE_TOKEN);
  });
});
