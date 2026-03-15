import { Link } from "react-router-dom";
import { type ReactNode } from "react";
import "./Header.css";

interface HeaderProps {
  title: string;
  backLink?: string;          // e.g. "/children"
  backLabel?: string;         // e.g. "Back"
  right?: ReactNode;          // e.g. <Link to="/settings">Settings</Link>
}

export function Header({ title, backLink, backLabel = "←", right }: HeaderProps) {
  return (
    <header className="header">
      <div className="header-left">
        {backLink && (
          <Link to={backLink} className="header-back" aria-label="Go back">
            {backLabel}
          </Link>
        )}
        <h1 className="header-title">{title}</h1>
      </div>
      <div className="header-right">
        {right ?? null}
      </div>
    </header>
  );
}
