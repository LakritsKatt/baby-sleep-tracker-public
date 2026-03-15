import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import type { Child } from "../types";
import { Header } from "../components/Header";
import EmptyState from "../components/EmptyState";
import "./Pages.css";

export default function ChildrenPage() {
  const qc = useQueryClient();

  const { data: children, isLoading, error } = useQuery({
    queryKey: ["children"],
    queryFn: async (): Promise<Child[]> => (await api.get("/children")).data,
  });

  const [name, setName] = useState("");
  const createChild = useMutation({
    mutationFn: async (n: string) =>
      (await api.post("/children", { name: n.trim() })).data as Child,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["children"] });
      setName("");
    },
  });

  return (
    <div className="page-container">
      <Header title="Children" right={<Link to="/settings">⚙️ Settings</Link>} />

      <div className="form-row">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Child name"
        />
        <button
          disabled={!name.trim() || createChild.isPending}
          onClick={() => createChild.mutate(name)}
        >
          {createChild.isPending ? "Adding..." : "Add child"}
        </button>
      </div>

      {isLoading && <p className="loading-message">Loading…</p>}
      {error && <p className="error-message">Failed to load children</p>}

      {!isLoading && !error && (children ?? []).length === 0 ? (
        <EmptyState
          icon="👶"
          title="No children added yet"
          message="Add your baby's profile above to start tracking sleep sessions"
        />
      ) : (
        <ul className="children-list">
          {(children ?? []).map((c) => (
            <li key={c.id} className="child-item">
              <Link to={`/children/${c.id}`} className="child-link">{c.name}</Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
