// src/pages/LoginPage.tsx
import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../state/auth";
import { login as apiLogin, register as apiRegister, getApiErrorMessage } from "../lib/api";
import "./LoginPage.css";

export default function LoginPage() {
  const { login: setToken } = useAuth();
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = isLogin
        ? await apiLogin({ email, password })
        : await apiRegister({ email, password });

      setToken(response.access_token);
      // Navigate to the app after successful authentication
      navigate("/children");
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const toggleMode = () => {
    setIsLogin(!isLogin);
    setError("");
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-header">
          <h1>🌙 Baby Sleep Tracker</h1>
          <p>{isLogin ? "Welcome back!" : "Create your account"}</p>
        </div>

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

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete={isLogin ? "current-password" : "new-password"}
              disabled={loading}
              placeholder={isLogin ? "Enter password" : "Min 8 characters"}
              minLength={8}
            />
          </div>

          {error && <div className="error-message">{error}</div>}

          <div className="login-actions">
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? "Please wait..." : isLogin ? "Sign In" : "Create Account"}
            </button>

            <div className="divider">or</div>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={toggleMode}
              disabled={loading}
            >
              {isLogin ? "Create new account" : "Sign in instead"}
            </button>
          </div>

          {isLogin && (
            <Link to="/forgot-password" className="forgot-password-link">
              Forgot password?
            </Link>
          )}
        </form>
      </div>
    </div>
  );
}
