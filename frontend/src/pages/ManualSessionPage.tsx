// src/pages/ManualSessionPage.tsx
import ManualSessionForm from "../components/ManualSessionForm";
import { Header } from "../components/Header";
import { useCurrentChild } from "../state/currentChild";
import "./Pages.css";

export default function ManualSessionPage() {
  const { child } = useCurrentChild();

  if (!child) {
    return (
      <div className="page-container">
        <Header title="Add sleep session" backLink="/children" />
        <p className="loading-message">No child selected</p>
      </div>
    );
  }

  return (
    <div className="page-container">
      <Header 
        title="Add sleep session manually" 
        backLink={`/children/${child.id}`}
      />

      <div className="page-section">
        <ManualSessionForm childId={child.id} />
      </div>
    </div>
  );
}
