import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { resetPassword, getApiErrorMessage } from "../lib/api";
import "./LoginPage.css";

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const navigate = useNavigate();

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    setError("");
    setLoading(true);
    try {
      await resetPassword(token, newPassword);
      setSuccess(true);
      setTimeout(() => navigate("/login"), 2000);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <div className="login-page">
        <div className="login-card">
          <div className="login-header">
            <h1>🌙 Baby Sleep Tracker</h1>
          </div>
          <div className="login-form">
            <div className="error-message">
              Invalid reset link. Please request a new one.
            </div>
            <div className="login-actions" style={{ marginTop: "1rem" }}>
              <Link to="/forgot-password" className="btn btn-primary" style={{ textAlign: "center" }}>
                Request new link
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-header">
          <h1>🌙 Baby Sleep Tracker</h1>
          <p>Choose a new password</p>
        </div>

        {success ? (
          <div className="login-form">
            <p style={{ textAlign: "center", marginBottom: "1.5rem" }}>
              Password updated! Redirecting to sign in…
            </p>
          </div>
        ) : (
          <form className="login-form" onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="new-password">New password</label>
              <input
                id="new-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                autoComplete="new-password"
                disabled={loading}
                placeholder="Min 8 characters"
                minLength={8}
              />
            </div>

            <div className="form-group">
              <label htmlFor="confirm-password">Confirm password</label>
              <input
                id="confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                autoComplete="new-password"
                disabled={loading}
                placeholder="Repeat new password"
                minLength={8}
              />
            </div>

            {error && <div className="error-message">{error}</div>}

            <div className="login-actions">
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? "Saving..." : "Set new password"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
