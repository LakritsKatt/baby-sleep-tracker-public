import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { forgotPassword, getApiErrorMessage } from "../lib/api";
import "./LoginPage.css";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await forgotPassword(email);
      setSubmitted(true);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-header">
          <h1>🌙 Baby Sleep Tracker</h1>
          <p>Reset your password</p>
        </div>

        {submitted ? (
          <div className="login-form">
            <p style={{ textAlign: "center", marginBottom: "1.5rem" }}>
              If that email is registered, you'll receive a reset link shortly.
              Check your inbox (and spam folder).
            </p>
            <div className="login-actions">
              <Link to="/login" className="btn btn-secondary" style={{ textAlign: "center" }}>
                Back to sign in
              </Link>
            </div>
          </div>
        ) : (
          <form className="login-form" onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="email">Email</label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                disabled={loading}
                placeholder="you@example.com"
              />
            </div>

            {error && <div className="error-message">{error}</div>}

            <div className="login-actions">
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? "Sending..." : "Send reset link"}
              </button>

              <div className="divider">or</div>

              <Link to="/login" className="btn btn-secondary" style={{ textAlign: "center" }}>
                Back to sign in
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
