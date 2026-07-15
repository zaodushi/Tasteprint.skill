import { ArrowUpRight, GitBranch, RotateCcw } from "lucide-react";
import type { Dispatch } from "react";
import type { ExplorerAction } from "../../state";
import type { ExplorerState, PublicCase } from "../../types";
import { EmptyState, SourceBadge, SourceIcon, StatusBadge, TraceFlow } from "../../components/shared";

export function SignalsStage({
  caseData,
  state,
  dispatch,
  onInspect,
}: {
  caseData: PublicCase;
  state: ExplorerState;
  dispatch: Dispatch<ExplorerAction>;
  onInspect: () => void;
}) {
  const visibleEvidence = caseData.evidence.filter((item) => state.sourceFilters.includes(item.source));
  const selected = caseData.evidence.find((item) => item.id === state.selectedEvidenceId) ?? visibleEvidence[0];

  const selectEvidence = (id: string) => {
    dispatch({ type: "select-evidence", id });
    onInspect();
  };

  const showTrace = (id: string) => {
    dispatch({ type: "select-evidence", id });
    dispatch({ type: "set-trace", enabled: true });
  };

  const traceNodes = selected
    ? (() => {
        const prior = caseData.priors.find((item) => selected.relatedPriorIds.includes(item.id));
        const hypothesis = prior
          ? caseData.hypotheses.find((item) => item.priorIds.includes(prior.id))
          : undefined;
        const candidate = hypothesis
          ? caseData.candidates.find((item) => item.hypothesisIds.includes(hypothesis.id))
          : undefined;
        return [
          { id: selected.id, label: selected.displayTitle, meta: `${selected.source} signal`, status: selected.status, active: true },
          ...(prior ? [{ id: prior.id, label: prior.label, meta: "Profile prior", status: prior.status }] : []),
          ...(hypothesis ? [{ id: hypothesis.id, label: hypothesis.label, meta: "Task hypothesis", status: hypothesis.status }] : []),
          ...(candidate ? [{ id: candidate.id, label: candidate.brand, meta: `Recorded rank ${candidate.rank}`, status: candidate.status }] : []),
        ];
      })()
    : [];

  return (
    <section className="stage-view" aria-labelledby="signals-heading">
      <header className="stage-header">
        <div>
          <span className="eyebrow">01 / Authorized inputs</span>
          <h1 id="signals-heading" tabIndex={-1}>Signals</h1>
          <p>Inspect the small public evidence set used to explain this recorded profile.</p>
        </div>
        <span className="record-count">{visibleEvidence.length} of {caseData.evidence.length} excerpts</span>
      </header>

      <div className="source-summary-grid" aria-label="Source overview">
        {caseData.sources.map((source) => {
          const enabled = state.sourceFilters.includes(source.id);
          return (
            <button
              type="button"
              className={`source-summary source-${source.id}${enabled ? " is-enabled" : ""}`}
              key={source.id}
              aria-pressed={enabled}
              onClick={() => dispatch({ type: "toggle-source", source: source.id })}
            >
              <span className="source-summary-top">
                <SourceIcon source={source.id} size={17} />
                <strong>{source.label}</strong>
                <span>{source.includedCount}/{source.recordCount}</span>
              </span>
              <small>{source.description}</small>
              <span className="source-status">{enabled ? "Visible" : "Hidden"} · {source.status}</span>
            </button>
          );
        })}
      </div>

      <div className="section-toolbar">
        <div>
          <h2>Evidence excerpts</h2>
          <p>Only allow-listed summaries are shown; complete account histories are not loaded by this site.</p>
        </div>
        {state.traceEnabled ? (
          <button type="button" className="text-button" onClick={() => dispatch({ type: "set-trace", enabled: false })}>
            Hide trace
          </button>
        ) : null}
      </div>

      {state.traceEnabled && traceNodes.length > 1 ? (
        <div className="trace-panel" aria-live="polite">
          <div className="trace-panel-title">
            <GitBranch size={17} aria-hidden="true" />
            <div><strong>Focused trace</strong><span>One evidence route through the public case</span></div>
          </div>
          <TraceFlow nodes={traceNodes} />
        </div>
      ) : null}

      {visibleEvidence.length === 0 ? (
        <EmptyState
          title="No sources are visible"
          detail="Enable at least one source to inspect its approved evidence excerpts."
          action={
            <button type="button" className="secondary-button" onClick={() => dispatch({ type: "set-sources", sources: caseData.sources.map(({ id }) => id) })}>
              <RotateCcw size={16} aria-hidden="true" /> Restore all sources
            </button>
          }
        />
      ) : (
        <div className="evidence-list">
          {visibleEvidence.map((item) => {
            const active = item.id === state.selectedEvidenceId;
            return (
              <article className={`evidence-row${active ? " is-selected" : ""}`} key={item.id}>
                <button type="button" className="evidence-select" onClick={() => selectEvidence(item.id)}>
                  <span className={`source-rule source-${item.source}`} aria-hidden="true" />
                  <span className="evidence-main">
                    <span className="evidence-meta"><SourceBadge source={item.source} /><span>{item.kind}</span></span>
                    <strong>{item.displayTitle}</strong>
                    <span className="evidence-detail">{item.sanitizedDetail}</span>
                  </span>
                  <span className="evidence-status"><StatusBadge status={item.status} compact /><span>{item.relatedPriorIds.length} linked prior{item.relatedPriorIds.length === 1 ? "" : "s"}</span></span>
                </button>
                <button type="button" className="row-action" onClick={() => showTrace(item.id)} aria-label={`Show trace from ${item.displayTitle}`}>
                  Trace <ArrowUpRight size={15} aria-hidden="true" />
                </button>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
