import {
  CircleDot,
  Code2,
  Database,
  FileText,
  Fingerprint,
  Layers3,
  ListOrdered,
  Play,
  RotateCcw,
  X,
} from "lucide-react";
import { useEffect, useRef } from "react";
import type { Dispatch, ReactNode } from "react";
import { ExternalAnchor, SourceIcon } from "./shared";
import type { ExplorerAction } from "../state";
import type { ExplorerState, PublicCase, Stage } from "../types";

const stageItems: Array<{ id: Stage; label: string; description: string; icon: typeof Database }> = [
  { id: "signals", label: "Signals", description: "Authorized source excerpts", icon: Database },
  { id: "tasteprint", label: "Tasteprint", description: "Cautious profile priors", icon: Fingerprint },
  { id: "task", label: "Task", description: "Prompt and hypotheses", icon: FileText },
  { id: "results", label: "Results", description: "Recorded Top 5", icon: ListOrdered },
];

export function AppHeader({
  caseData,
  introActive,
  onReplay,
}: {
  caseData: PublicCase;
  introActive: boolean;
  onReplay: () => void;
}) {
  return (
    <>
      <header className="app-header">
        <a className="brand" href={window.location.pathname} aria-label="Tasteprint Evidence Explorer home">
          <span className="brand-mark" aria-hidden="true"><Fingerprint size={18} /></span>
          <span className="brand-copy">
            <strong>Tasteprint</strong>
            <small>Evidence Explorer</small>
          </span>
        </a>
        <div className="header-actions">
          <span className="archive-chip"><CircleDot size={14} aria-hidden="true" /> Recorded case</span>
          <ExternalAnchor href={caseData.resources.videoUrl} className="header-link" label="Watch demo recording in a new tab">
            <Play size={16} aria-hidden="true" />
            <span>Watch demo</span>
          </ExternalAnchor>
          <ExternalAnchor href={caseData.resources.repositoryUrl} className="header-link" label="Open source code in a new tab">
            <Code2 size={16} aria-hidden="true" />
            <span>Source</span>
          </ExternalAnchor>
          {!introActive ? (
            <button className="header-link" type="button" onClick={onReplay} aria-label="Replay the agent demonstration">
              <RotateCcw size={16} aria-hidden="true" />
              <span>Replay</span>
            </button>
          ) : null}
        </div>
      </header>
      <div className="context-strip">
        <span><strong>Standing-desk frame recommendation</strong></span>
        <span className="context-spacer" />
        <span className="case-scope"><Layers3 size={14} aria-hidden="true" /> Signals to recommendations</span>
      </div>
    </>
  );
}

export function SourceRail({
  caseData,
  state,
  dispatch,
  onReset,
}: {
  caseData: PublicCase;
  state: ExplorerState;
  dispatch: Dispatch<ExplorerAction>;
  onReset: () => void;
}) {
  return (
    <aside className="source-rail" aria-label="Case navigation and source filters">
      <nav aria-label="Case stages">
        <p className="rail-label">Case path</p>
        <ol className="stage-list">
          {stageItems.map((stage, index) => {
            const Icon = stage.icon;
            const active = state.view === "case" && state.stage === stage.id;
            return (
              <li key={stage.id}>
                <button
                  type="button"
                  className={`stage-button${active ? " is-active" : ""}`}
                  aria-current={active ? "page" : undefined}
                  aria-label={`${stage.label} stage`}
                  onClick={() => dispatch({ type: "set-stage", stage: stage.id })}
                >
                  <span className="stage-number">{index + 1}</span>
                  <Icon size={17} aria-hidden="true" />
                  <span>
                    <strong>{stage.label}</strong>
                    <small>{stage.description}</small>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <fieldset className="source-filters">
        <legend className="rail-label">Visible sources</legend>
        {caseData.sources.map((source) => (
          <label className={`source-filter source-${source.id}`} key={source.id}>
            <input
              type="checkbox"
              checked={state.sourceFilters.includes(source.id)}
              onChange={() => dispatch({ type: "toggle-source", source: source.id })}
            />
            <SourceIcon source={source.id} size={16} />
            <span>{source.label}</span>
            <strong>{source.includedCount}</strong>
          </label>
        ))}
      </fieldset>

      <button type="button" className="rail-reset" onClick={onReset}>
        <RotateCcw size={16} aria-hidden="true" />
        Reset case
      </button>
    </aside>
  );
}

export function MobileStageNav({ state, dispatch }: { state: ExplorerState; dispatch: Dispatch<ExplorerAction> }) {
  return (
    <nav className="mobile-stage-nav" aria-label="Case stages">
      {stageItems.map((stage) => (
        <button
          type="button"
          key={stage.id}
          className={state.view === "case" && state.stage === stage.id ? "is-active" : ""}
          aria-current={state.view === "case" && state.stage === stage.id ? "page" : undefined}
          aria-label={`${stage.label} stage`}
          onClick={() => dispatch({ type: "set-stage", stage: stage.id })}
        >
          {stage.label}
        </button>
      ))}
    </nav>
  );
}

export function InspectorShell({
  open,
  modal,
  title,
  children,
  onClose,
}: {
  open: boolean;
  modal: boolean;
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const panelRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!open || !modal) return;

    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusPanel = window.requestAnimationFrame(() => headingRef.current?.focus());
    const panel = panelRef.current;
    const trapFocus = (event: KeyboardEvent) => {
      if (event.key !== "Tab" || !panel) return;
      const focusable = [...panel.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )].filter((element) => !element.hasAttribute("inert"));
      if (focusable.length === 0) {
        event.preventDefault();
        headingRef.current?.focus();
        return;
      }
      const first = focusable[0]!;
      const last = focusable.at(-1)!;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", trapFocus);
    return () => {
      window.cancelAnimationFrame(focusPanel);
      document.removeEventListener("keydown", trapFocus);
      previouslyFocused?.focus({ preventScroll: true });
    };
  }, [modal, open]);

  return (
    <>
      <button
        type="button"
        className={`inspector-scrim${open ? " is-open" : ""}`}
        aria-label="Close details"
        onClick={onClose}
        tabIndex={open ? 0 : -1}
      />
      <aside
        ref={panelRef}
        className={`inspector${open ? " is-open" : ""}`}
        aria-label={`${title} details`}
        aria-hidden={!open}
        aria-modal={modal && open ? true : undefined}
        inert={!open}
        role={modal ? "dialog" : undefined}
      >
        <div className="inspector-header">
          <div>
            <span>Inspector</span>
            <h2 ref={headingRef} tabIndex={-1}>{title}</h2>
          </div>
          <button type="button" className="icon-button inspector-close" onClick={onClose} title="Close details">
            <X size={18} aria-hidden="true" />
            <span className="sr-only">Close details</span>
          </button>
        </div>
        <div className="inspector-body">{children}</div>
      </aside>
    </>
  );
}
