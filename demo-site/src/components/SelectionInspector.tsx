import type { Dispatch } from "react";
import { ArrowRight, CalendarDays, CheckCircle2, GitBranch, Hash, Link2, TriangleAlert } from "lucide-react";
import { ExternalAnchor, ProductVisual, RelationBadge, SourceBadge, StatusBadge } from "./shared";
import type { ExplorerAction } from "../state";
import type { ExplorerState, PublicCase } from "../types";

export function SelectionInspector({
  caseData,
  state,
  dispatch,
  onNavigate,
}: {
  caseData: PublicCase;
  state: ExplorerState;
  dispatch: Dispatch<ExplorerAction>;
  onNavigate: () => void;
}) {
  if (state.stage === "signals") {
    const item = caseData.evidence.find((evidence) => evidence.id === state.selectedEvidenceId) ?? caseData.evidence[0];
    if (!item) return null;
    const priors = caseData.priors.filter((prior) => item.relatedPriorIds.includes(prior.id));
    const provenance = caseData.provenance.filter((record) => item.provenanceIds.includes(record.id));
    return (
      <>
        <div className="inspector-title-block">
          <SourceBadge source={item.source} />
          <h3>{item.displayTitle}</h3>
          <StatusBadge status={item.status} />
        </div>
        <dl className="inspector-metadata">
          <div><dt>Behavior</dt><dd>{item.kind}</dd></div>
          <div><dt>Evidence role</dt><dd>{item.role}</dd></div>
          <div><dt>Captured</dt><dd><CalendarDays size={14} aria-hidden="true" /> {item.capturedAt}</dd></div>
        </dl>
        <section className="inspector-section"><h4>Sanitized detail</h4><p>{item.sanitizedDetail}</p></section>
        <section className="inspector-section">
          <h4>Related Tasteprint priors</h4>
          <div className="inspector-link-list">
            {priors.map((prior) => (
              <button type="button" key={prior.id} onClick={() => {
                dispatch({ type: "select-prior", id: prior.id });
                dispatch({ type: "set-stage", stage: "tasteprint" });
                onNavigate();
              }}>
                <span><strong>{prior.label}</strong><small>{prior.confidence} confidence</small></span><ArrowRight size={16} aria-hidden="true" />
              </button>
            ))}
          </div>
        </section>
        <section className="inspector-section">
          <h4>Provenance</h4>
          {provenance.map((record) => (
            <div className="provenance-card" key={record.id}>
              <code>{record.sanitizedPath}</code>
              <span><Hash size={13} aria-hidden="true" /> {record.sourceFileHash.slice(0, 12)}...</span>
              <small>{record.selectors.length} approved selector{record.selectors.length === 1 ? "" : "s"}</small>
            </div>
          ))}
        </section>
      </>
    );
  }

  if (state.stage === "tasteprint") {
    const prior = caseData.priors.find((item) => item.id === state.selectedPriorId) ?? caseData.priors[0];
    if (!prior) return null;
    const edges = caseData.edges.filter((edge) => edge.toId === prior.id);
    const hypotheses = caseData.hypotheses.filter((item) => item.priorIds.includes(prior.id));
    return (
      <>
        <div className="inspector-title-block">
          <span className="inspector-kicker">{prior.category}</span>
          <h3>{prior.label}</h3>
          <div className="badge-line"><span className={`confidence confidence-${prior.confidence}`}>{prior.confidence} confidence</span><StatusBadge status={prior.status} /></div>
        </div>
        <section className="inspector-section"><h4>Cautious statement</h4><p>{prior.cautiousStatement}</p></section>
        <section className="inspector-section"><h4>Scope</h4><p>{prior.scope}</p></section>
        <section className="inspector-section warning-section"><h4><TriangleAlert size={15} aria-hidden="true" /> Uncertainty</h4><p>{prior.uncertainty}</p></section>
        <section className="inspector-section">
          <h4>Evidence relationships</h4>
          <div className="inspector-link-list">
            {edges.map((edge) => {
              const evidence = caseData.evidence.find((item) => item.id === edge.fromId);
              if (!evidence) return null;
              return (
                <button type="button" key={edge.id} onClick={() => {
                  dispatch({ type: "select-evidence", id: evidence.id });
                  dispatch({ type: "set-stage", stage: "signals" });
                  onNavigate();
                }}>
                  <span><strong>{evidence.displayTitle}</strong><small>{evidence.source} · {edge.role}</small></span><RelationBadge relation={edge.relation} />
                </button>
              );
            })}
          </div>
        </section>
        {hypotheses.length > 0 ? (
          <section className="inspector-section">
            <h4>Used in this task</h4>
            <div className="inspector-link-list">
              {hypotheses.map((hypothesis) => (
                <button type="button" key={hypothesis.id} onClick={() => {
                  dispatch({ type: "select-hypothesis", id: hypothesis.id });
                  dispatch({ type: "set-stage", stage: "task" });
                  onNavigate();
                }}><span><strong>{hypothesis.label}</strong><small>{hypothesis.sourceClass}</small></span><ArrowRight size={16} aria-hidden="true" /></button>
              ))}
            </div>
          </section>
        ) : null}
      </>
    );
  }

  if (state.stage === "task") {
    const hypothesis = caseData.hypotheses.find((item) => item.id === state.selectedHypothesisId) ?? caseData.hypotheses[0];
    if (!hypothesis) return null;
    const priors = caseData.priors.filter((prior) => hypothesis.priorIds.includes(prior.id));
    const candidates = caseData.candidates.filter((candidate) => candidate.hypothesisIds.includes(hypothesis.id));
    return (
      <>
        <div className="inspector-title-block">
          <span className="inspector-kicker">{hypothesis.feature}</span>
          <h3>{hypothesis.label}</h3>
          <div className="badge-line"><span className={`strength strength-${hypothesis.strength}`}>{hypothesis.strength}</span><StatusBadge status={hypothesis.status} /></div>
        </div>
        <section className="inspector-section"><h4>Hypothesis</h4><p>{hypothesis.statement}</p></section>
        <dl className="inspector-metadata">
          <div><dt>Polarity</dt><dd>{hypothesis.polarity}</dd></div>
          <div><dt>Confidence</dt><dd>{hypothesis.confidence}</dd></div>
          <div><dt>Source class</dt><dd>{hypothesis.sourceClass}</dd></div>
        </dl>
        <section className="inspector-section"><h4>Evidence summary</h4><p>{hypothesis.evidenceSummary}</p></section>
        <section className="inspector-section"><h4>Recommendation use</h4><p>{hypothesis.recommendationUse}</p></section>
        <section className="inspector-section"><h4>Scope</h4><p>{hypothesis.scope}</p></section>
        {priors.length > 0 ? (
          <section className="inspector-section"><h4>Profile basis</h4><div className="inspector-link-list">{priors.map((prior) => (
            <button type="button" key={prior.id} onClick={() => {
              dispatch({ type: "select-prior", id: prior.id });
              dispatch({ type: "set-stage", stage: "tasteprint" });
              onNavigate();
            }}><span><strong>{prior.label}</strong><small>{prior.confidence} confidence</small></span><ArrowRight size={16} aria-hidden="true" /></button>
          ))}</div></section>
        ) : null}
        <section className="inspector-section"><h4>Candidate connections</h4><div className="inspector-link-list">{candidates.map((candidate) => (
          <button type="button" key={candidate.id} onClick={() => {
            dispatch({ type: "select-candidate", id: candidate.id });
            dispatch({ type: "set-stage", stage: "results" });
            onNavigate();
          }}><span><strong>{candidate.brand}</strong><small>Archived rank {candidate.rank}</small></span><ArrowRight size={16} aria-hidden="true" /></button>
        ))}</div></section>
      </>
    );
  }

  const candidate = caseData.candidates.find((item) => item.id === state.selectedCandidateId) ?? caseData.candidates[0];
  if (!candidate) return null;
  const hypotheses = caseData.hypotheses.filter((item) => candidate.hypothesisIds.includes(item.id));
  const traceEdges = caseData.edges.filter((edge) => edge.toId === candidate.id);
  return (
    <>
      <ProductVisual candidate={candidate} />
      <div className="inspector-title-block candidate-inspector-title">
        <span className="candidate-rank-label">Archived rank {candidate.rank}</span>
        <h3>{candidate.name}</h3>
        <StatusBadge status={candidate.status} />
      </div>
      <section className="inspector-section"><h4>Archived explanation</h4><p>{candidate.archivedExplanation}</p></section>
      <section className="inspector-section">
        <h4>Captured facts</h4>
        <dl className="fact-list">
          {candidate.facts.map((fact) => <div key={fact.label}><dt>{fact.label}</dt><dd>{fact.value}</dd></div>)}
        </dl>
      </section>
      <section className="inspector-section"><h4>Feature record</h4><ul className="check-list">{candidate.features.map((feature) => <li key={feature}><CheckCircle2 size={15} aria-hidden="true" /> {feature}</li>)}</ul></section>
      <section className="inspector-section">
        <h4><GitBranch size={15} aria-hidden="true" /> Evidence trace</h4>
        <div className="candidate-trace-list">
          {traceEdges.map((edge) => {
            const hypothesis = hypotheses.find((item) => item.id === edge.fromId);
            return hypothesis ? (
              <button type="button" key={edge.id} onClick={() => {
                dispatch({ type: "select-hypothesis", id: hypothesis.id });
                dispatch({ type: "set-stage", stage: "task" });
                onNavigate();
              }}>
                <span><strong>{hypothesis.label}</strong><small>{edge.rationale}</small></span><StatusBadge status={edge.status} compact />
              </button>
            ) : null;
          })}
        </div>
      </section>
      {candidate.concerns.length > 0 ? <section className="inspector-section warning-section"><h4><TriangleAlert size={15} aria-hidden="true" /> Evidence limits</h4><ul>{candidate.concerns.map((concern) => <li key={concern}>{concern}</li>)}</ul></section> : null}
      <ExternalAnchor href={candidate.amazonUrl} className="primary-external" label={`Open historical Amazon link for ${candidate.name} in a new tab`}>
        <Link2 size={16} aria-hidden="true" /> Open historical product link
      </ExternalAnchor>
      <p className="external-note">Amazon opens in a new tab. This demo does not validate or prefetch the current page.</p>
    </>
  );
}
