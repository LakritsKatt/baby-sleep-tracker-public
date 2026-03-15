// Tests for ProtectedRoute: redirects unauthenticated users and renders children when logged in.
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import ProtectedRoute from "../ProtectedRoute";
import { AuthProvider } from "../../state/auth";

const TOKEN_KEY = "auth_token";

function renderWithAuth(isLoggedIn: boolean) {
  if (isLoggedIn) {
    localStorage.setItem(TOKEN_KEY, "fake.jwt.token");
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }

  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={["/protected"]}>
        <Routes>
          <Route
            path="/protected"
            element={
              <ProtectedRoute>
                <p>Secret content</p>
              </ProtectedRoute>
            }
          />
          <Route path="/login" element={<p>Login page</p>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );
}

beforeEach(() => localStorage.clear());
afterEach(() => localStorage.clear());

describe("ProtectedRoute", () => {
  it("redirects to /login when not authenticated", () => {
    renderWithAuth(false);
    expect(screen.getByText("Login page")).toBeInTheDocument();
    expect(screen.queryByText("Secret content")).not.toBeInTheDocument();
  });

  it("renders children when authenticated", () => {
    renderWithAuth(true);
    expect(screen.getByText("Secret content")).toBeInTheDocument();
    expect(screen.queryByText("Login page")).not.toBeInTheDocument();
  });
});
