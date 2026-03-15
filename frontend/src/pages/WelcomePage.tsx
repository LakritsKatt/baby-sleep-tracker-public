// src/pages/WelcomePage.tsx
import { useNavigate } from "react-router-dom";
import "./Pages.css";

export default function WelcomePage() {
  const navigate = useNavigate();

  return (
    <div className="page-container welcome-page">
      <div className="welcome-content">
        <div className="welcome-header">
          <h1 className="welcome-title">👶 Baby Sleep Tracker</h1>
          <p className="welcome-subtitle">
            Track your baby's sleep patterns with ease
          </p>
        </div>

        <div className="welcome-steps">
          <div className="welcome-step">
            <div className="welcome-step-number">1</div>
            <div className="welcome-step-content">
              <h3>Add your baby's profile</h3>
              <p>Create a profile to start tracking</p>
            </div>
          </div>

          <div className="welcome-step">
            <div className="welcome-step-number">2</div>
            <div className="welcome-step-content">
              <h3>Log sleep sessions</h3>
              <p>Tap Start/Stop to track sleep in real-time</p>
            </div>
          </div>

          <div className="welcome-step">
            <div className="welcome-step-number">3</div>
            <div className="welcome-step-content">
              <h3>Track patterns</h3>
              <p>View sleep duration, mood, and notes</p>
            </div>
          </div>
        </div>

        <button
          className="welcome-button"
          onClick={() => navigate("/children")}
        >
          Get Started
        </button>

        <p className="welcome-footer">
          Designed for night-time use with a calm, dark interface
        </p>
      </div>
    </div>
  );
}
