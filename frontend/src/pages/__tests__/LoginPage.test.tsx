// Tests for LoginPage: form rendering, error display, and login/register mode toggle.
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import LoginPage from "../LoginPage";
import { AuthProvider } from "../../state/auth";

// Mock the API module so no real HTTP calls are made
vi.mock("../../lib/api", () => ({
  login: vi.fn(),
  register: vi.fn(),
  getApiErrorMessage: vi.fn((err: unknown) => {
    if (err instanceof Error) return err.message;
    return "Unexpected error";
  }),
}));

import * as api from "../../lib/api";

function renderLoginPage() {
  const qc = new QueryClient();
  return render(
    <QueryClientProvider client={qc}>
      <AuthProvider>
        <MemoryRouter initialEntries={["/login"]}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/children" element={<p>App home</p>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
});
afterEach(() => localStorage.clear());

describe("LoginPage", () => {
  it("renders email and password fields in login mode", () => {
    renderLoginPage();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /sign in/i })).toBeInTheDocument();
  });

  it("shows an error message when login fails", async () => {
    vi.mocked(api.login).mockRejectedValueOnce(new Error("Invalid credentials"));

    renderLoginPage();
    const user = userEvent.setup();

    await user.type(screen.getByLabelText(/email/i), "bad@example.com");
    await user.type(screen.getByLabelText(/password/i), "wrongpassword");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText("Invalid credentials")).toBeInTheDocument();
    });
  });

  it("switches to register mode when the toggle button is clicked", async () => {
    renderLoginPage();
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: /create new account/i }));

    expect(screen.getByRole("button", { name: /create account/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /sign in instead/i })).toBeInTheDocument();
  });
});
