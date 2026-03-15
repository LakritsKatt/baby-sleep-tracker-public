import { Routes, Route, Navigate } from "react-router-dom";
import ChildrenPage from "./pages/ChildrenPage";
import ChildSessionsPage from "./pages/ChildSessionsPage";
import SettingsPage from "./pages/SettingsPage";
import ManualSessionPage from "./pages/ManualSessionPage";
import LoginPage from "./pages/LoginPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import UndoToast from "./components/UndoToast";
import SyncIndicator from "./components/SyncIndicator";
import ProtectedRoute from "./components/ProtectedRoute";
import ErrorBoundary from "./components/ErrorBoundary";


export default function App() {
  return (
    <ErrorBoundary>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/" element={<Navigate to="/children" replace />} />
        <Route
          path="/children"
          element={
            <ProtectedRoute>
              <ChildrenPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/children/:id"
          element={
            <ProtectedRoute>
              <ChildSessionsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/sessions/new"
          element={
            <ProtectedRoute>
              <ManualSessionPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <SettingsPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<p style={{ padding: 16 }}>Not found</p>} />
      </Routes>
      
      <UndoToast />
      <SyncIndicator />
    </ErrorBoundary>
  );
}
