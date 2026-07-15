import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { App } from "./App";
import { publicCaseResult } from "./data/case";
import "./styles/index.css";

const rootElement = document.getElementById("root");
if (!rootElement) throw new Error("Application root is missing.");

const root = createRoot(rootElement);
root.render(
  <StrictMode>
    {publicCaseResult.data ? (
      <App caseData={publicCaseResult.data} />
    ) : (
      <main className="fatal-error" aria-labelledby="fatal-heading">
        <AlertTriangle size={28} aria-hidden="true" />
        <span className="eyebrow">Public case unavailable</span>
        <h1 id="fatal-heading">The public case did not pass validation.</h1>
        <p>{publicCaseResult.error?.message ?? "Unknown data error."}</p>
        <button type="button" className="secondary-button" onClick={() => window.location.reload()}>
          <RotateCcw size={16} aria-hidden="true" /> Retry
        </button>
      </main>
    )}
  </StrictMode>,
);
