// src/pages/SettingsPage.tsx
import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { api, exportSessions } from "../lib/api";
import type { Child } from "../types";
import { Header } from "../components/Header";
import ConfirmDialog from "../components/ConfirmDialog";
import { useAuth } from "../state/auth";
import "./Pages.css";

type Settings = { 
  id: number; 
  night_start: string; 
  night_end: string;
};

export default function SettingsPage() {
  const qc = useQueryClient();
  const { logout } = useAuth();
  const navigate = useNavigate();

  // ----- fetch settings -----
  const { data: settings, isLoading: sLoading, error: sError } = useQuery({
    queryKey: ["settings"],
    queryFn: async (): Promise<Settings> => (await api.get("/settings")).data,
  });

  const [nightStart, setNightStart] = useState<string>("");
  const [nightEnd, setNightEnd] = useState<string>("");
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: number; name: string } | null>(null);
  const [deleteSessionConfirm, setDeleteSessionConfirm] = useState<{ childId: number; childName: string } | null>(null);
  const [deleteSessionError, setDeleteSessionError] = useState<string | null>(null);
  const [exportLoading, setExportLoading] = useState<"csv" | "xlsx" | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  useEffect(() => {
    if (settings) {
      setNightStart(settings.night_start);
      setNightEnd(settings.night_end);
    }
  }, [settings]);

  const updateSettings = useMutation({
    mutationFn: async (updates: { night_start: string; night_end: string }) =>
      (await api.put("/settings", updates)).data as Settings,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["settings"] });
    },
  });

  const handleNightStartChange = (value: string) => {
    setNightStart(value);
    updateSettings.mutate({ night_start: value, night_end: nightEnd });
  };

  const handleNightEndChange = (value: string) => {
    setNightEnd(value);
    updateSettings.mutate({ night_start: nightStart, night_end: value });
  };

  // ----- children list -----
  const { data: children } = useQuery({
    queryKey: ["children"],
    queryFn: async (): Promise<Child[]> => (await api.get("/children")).data,
  });

  const renameChild = useMutation({
    mutationFn: async ({ id, name }: { id: number; name: string }) =>
      (await api.put(`/children/${id}`, { name })).data as Child,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["children"] }),
  });

  const deleteChild = useMutation({
    mutationFn: async (id: number) => (await api.delete(`/children/${id}`)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["children"] });
      setDeleteConfirm(null);
    },
  });

  const deleteLastSession = useMutation({
    mutationFn: async (childId: number) => {
      // Fetch the most recent session within last 7 days only
      const sessions = (await api.get(`/children/${childId}/sessions`, {
        params: { limit: 1, hours: 168 }
      })).data;
      if (sessions && sessions.length > 0) {
        // Delete the first (most recent) session
        await api.delete(`/sleep_sessions/${sessions[0].id}`);
        return childId; // Return childId for use in onSuccess
      }
    },
    onSuccess: (childId) => {
      if (childId) {
        // Invalidate all session-related queries for this child
        qc.invalidateQueries({ queryKey: ["sessions"] });
        qc.invalidateQueries({ queryKey: ["recentSessions", childId] });
        qc.invalidateQueries({ queryKey: ["last7DaysSessions", childId] });
        qc.invalidateQueries({ queryKey: ["activeSession", childId] });
      }
      setDeleteSessionConfirm(null);
      setDeleteSessionError(null);
    },
  });

  const handleExport = async (format: "csv" | "xlsx") => {
    setExportLoading(format);
    setExportError(null);
    try {
      await exportSessions(format);
    } catch {
      setExportError("Export failed. Please try again.");
    } finally {
      setExportLoading(null);
    }
  };

  return (
    <div className="page-container">
      <Header title="Settings" backLink="/children" />

      <section className="page-section">
        <h2>Night window</h2>
        {sLoading ? (
          <p className="loading-message">Loading…</p>
        ) : sError ? (
          <p className="error-message">Failed to load settings</p>
        ) : (
          <>
            <div className="settings-window-controls">
              <div className="settings-field">
                <label>Night starts</label>
                <input
                  type="time"
                  value={nightStart}
                  onChange={(e) => handleNightStartChange(e.target.value)}
                  className="settings-time-input"
                />
              </div>
              <div className="settings-field">
                <label>Night ends</label>
                <input
                  type="time"
                  value={nightEnd}
                  onChange={(e) => handleNightEndChange(e.target.value)}
                  className="settings-time-input"
                />
              </div>
            </div>
            {updateSettings.isPending && (
              <p className="settings-saving">Saving...</p>
            )}
          </>
        )}
      </section>

      <section className="page-section">
        <h2>Children</h2>
        {deleteSessionError && (
          <p className="error-message" style={{ marginBottom: 'var(--spacing-md)' }}>
            {deleteSessionError}
          </p>
        )}
        {!children?.length ? (
          <p className="empty-state">No children yet.</p>
        ) : (
          <ul className="child-management-list">
            {(children ?? []).map((c) => (
              <li key={c.id} className="child-management-item">
                <input
                  defaultValue={c.name}
                  className="child-name-input"
                  onBlur={(e) => {
                    const name = e.target.value.trim();
                    if (name && name !== c.name) {
                      renameChild.mutate({ id: c.id, name });
                    }
                  }}
                  aria-label={`Rename ${c.name}`}
                />
                <div className="child-management-actions">
                  <button
                    onClick={async () => {
                      setDeleteSessionError(null);
                      // Invalidate and refetch sessions first to ensure fresh data
                      await qc.invalidateQueries({ queryKey: ["sessions"] });
                      await qc.invalidateQueries({ queryKey: ["recentSessions", c.id] });
                      await qc.invalidateQueries({ queryKey: ["last7DaysSessions", c.id] });
                      
                      // Check if there are any sessions in last 7 days before showing confirmation
                      try {
                        const response = await api.get(`/children/${c.id}/sessions`, {
                          params: { limit: 1, hours: 168 }
                        });
                        const sessions = response.data;
                        if (Array.isArray(sessions) && sessions.length > 0) {
                          setDeleteSessionConfirm({ childId: c.id, childName: c.name });
                        } else {
                          setDeleteSessionError("No sessions found in the last 7 days to delete");
                        }
                      } catch (error: any) {
                        console.error("Error checking sessions:", error);
                        setDeleteSessionError(error?.message || "Failed to check sessions");
                      }
                    }}
                    disabled={deleteLastSession.isPending}
                    className="btn-secondary"
                  >
                    Delete last session
                  </button>
                  <button
                    onClick={() => setDeleteConfirm({ id: c.id, name: c.name })}
                    disabled={deleteChild.isPending}
                    className="btn-danger"
                  >
                    Remove child
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      <section className="page-section">
        <h2>Account</h2>
        <button
          onClick={() => {
            logout();
            navigate("/login");
          }}
          className="btn-secondary"
          style={{ width: "100%" }}
        >
          Sign out
        </button>
      </section>

      </section>

      <section className="page-section">
        <h2>Export Data</h2>
        <p className="settings-description">
          Download all sleep sessions for all children as a flat spreadsheet — ready for graphing, trend analysis, or archiving.
        </p>
        {exportError && <p className="error-message">{exportError}</p>}
        <div className="export-buttons">
          <button
            onClick={() => handleExport("csv")}
            disabled={exportLoading !== null}
            className="btn-secondary"
          >
            {exportLoading === "csv" ? "Downloading…" : "Download CSV"}
          </button>
          <button
            onClick={() => handleExport("xlsx")}
            disabled={exportLoading !== null}
            className="btn-secondary"
          >
            {exportLoading === "xlsx" ? "Downloading…" : "Download Excel"}
          </button>
        </div>
      </section>

      <ConfirmDialog
        open={deleteConfirm !== null}
        title="Remove child?"
        message={`Are you sure you want to remove ${deleteConfirm?.name}? This will also delete all their sleep sessions. This action cannot be undone.`}
        confirmText="Remove"
        cancelText="Cancel"
        variant="danger"
        onConfirm={() => {
          if (deleteConfirm) {
            deleteChild.mutate(deleteConfirm.id);
          }
        }}
        onCancel={() => setDeleteConfirm(null)}
      />

      <ConfirmDialog
        open={deleteSessionConfirm !== null}
        title="Delete last session?"
        message={`Are you sure you want to delete the most recent sleep session for ${deleteSessionConfirm?.childName}? This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
        variant="danger"
        onConfirm={() => {
          if (deleteSessionConfirm) {
            deleteLastSession.mutate(deleteSessionConfirm.childId);
          }
        }}
        onCancel={() => {
          setDeleteSessionConfirm(null);
          setDeleteSessionError(null);
        }}
      />
    </div>
  );
}
