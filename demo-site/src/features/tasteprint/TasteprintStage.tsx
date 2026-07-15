import { ChevronRight, CircleGauge, GitBranch } from "lucide-react";
import type { Dispatch } from "react";
import { InfoCallout, RelationBadge, SourceBadge, StatusBadge, TraceFlow } from "../../components/shared";
import type { ExplorerAction } from "../../state";
import type { ExplorerState, PublicCase } from "../../types";

export function TasteprintStage({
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
  const selected = caseData.priors.find((prior) => prior.id === state.selectedPriorId) ?? caseData.priors[0];
  if (!selected) return null;

  const supportingEdges = caseData.edges.filter((edge) => edge.toId === selected.id);
  const visibleEdges = supportingEdges.filter((edge) => {
    const signal = caseData.evidence.find((item) => item.id === edge.fromId);
    return !signal || state.sourceFilters.includes(signal.source);
  });
  const relatedHypotheses = caseData.hypotheses.filter((hypothesis) => hypothesis.priorIds.includes(selected.id));
  const caseCandidate = relatedHypotheses
    .map((hypothesis) => caseData.candidates.find((candidate) => candidate.hypothesisIds.includes(hypothesis.id)))
    .find(Boolean);

  const traceNodes = [
    ...visibleEdges.slice(0, 2).map((edge) => {
      const signal = caseData.evidence.find((item) => item.id === edge.fromId);
      return signal
        ? { id: signal.id, label: signal.displayTitle, meta: `${signal.source} · ${edge.role}`, status: signal.status }
        : null;
    }).filter((node): node is NonNullable<typeof node> => node !== null),
    { id: selected.id, label: selected.label, meta: "Profile prior", status: selected.status, active: true },
    ...relatedHypotheses.slice(0, 1).map((item) => ({ id: item.id, label: item.label, meta: "Task hypothesis", status: item.status })),
    ...(caseCandidate ? [{ id: caseCandidate.id, label: caseCandidate.brand, meta: `Recorded rank ${caseCandidate.rank}`, status: caseCandidate.status }] : []),
  ];

  return (
    <section className="stage-view tasteprint-stage" aria-labelledby="tasteprint-heading">
      <header className="stage-header">
        <div>
          <span className="eyebrow">02 / Profile artifact</span>
          <h1 id="tasteprint-heading" tabIndex={-1}>Tasteprint</h1>
          <p>Review cautious priors and the cross-domain evidence that supports or qualifies them.</p>
        </div>
        <span className="record-count"><CircleGauge size={15} aria-hidden="true" /> Qualitative confidence</span>
      </header>

      <InfoCallout tone="neutral" title="Confidence is not a probability">
        High, medium, and low summarize evidence strength inside this recorded profile. They are not statistical scores.
      </InfoCallout>

      <div className="prior-grid">
        {caseData.priors.map((prior) => {
          const edges = caseData.edges.filter((edge) => edge.toId === prior.id);
          const visibleCount = edges.filter((edge) => {
            const item = caseData.evidence.find((evidence) => evidence.id === edge.fromId);
            return !item || state.sourceFilters.includes(item.source);
          }).length;
          const active = selected.id === prior.id;
          return (
            <button
              type="button"
              key={prior.id}
              className={`prior-card${active ? " is-selected" : ""}`}
              onClick={() => {
                dispatch({ type: "select-prior", id: prior.id });
                onInspect();
              }}
            >
              <span className="prior-card-top"><span>{prior.category}</span><StatusBadge status={prior.status} compact /></span>
              <strong>{prior.label}</strong>
              <p>{prior.cautiousStatement}</p>
              <span className="prior-card-foot">
                <span className={`confidence confidence-${prior.confidence}`}>{prior.confidence} confidence</span>
                <span>{visibleCount} visible support</span>
              </span>
            </button>
          );
        })}
      </div>

      <section className="trace-workspace" aria-labelledby="trace-heading">
        <div className="section-toolbar">
          <div>
            <h2 id="trace-heading"><GitBranch size={18} aria-hidden="true" /> Trace: {selected.label}</h2>
            <p>Source filters alter what is visible here; they never rewrite the recorded Top 5.</p>
          </div>
          <button type="button" className="text-button" onClick={() => dispatch({ type: "set-trace", enabled: !state.traceEnabled })}>
            {state.traceEnabled ? "Condense" : "Emphasize path"}
          </button>
        </div>

        {visibleEdges.length === 0 ? (
          <div className="unsupported-prior">
            <strong>Unsupported under the current source view</strong>
            <p>The recorded prior remains visible, but all of its supporting sources are currently filtered out.</p>
          </div>
        ) : (
          <TraceFlow nodes={traceNodes} label={`Trace for ${selected.label}`} />
        )}

        <div className="edge-list" aria-label="Visible evidence relationships">
          {visibleEdges.map((edge) => {
            const item = caseData.evidence.find((evidence) => evidence.id === edge.fromId);
            if (!item) return null;
            return (
              <button
                type="button"
                key={edge.id}
                className="edge-row"
                onClick={() => {
                  dispatch({ type: "select-evidence", id: item.id });
                  dispatch({ type: "set-stage", stage: "signals" });
                  onInspect();
                }}
              >
                <SourceBadge source={item.source} />
                <span className="edge-copy"><strong>{item.displayTitle}</strong><small>{edge.rationale}</small></span>
                <RelationBadge relation={edge.relation} />
                <ChevronRight size={17} aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </section>
    </section>
  );
}
