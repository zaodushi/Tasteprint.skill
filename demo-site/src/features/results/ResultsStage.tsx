import { useMemo, useState } from "react";
import type { Dispatch } from "react";
import {
  ArrowRight,
  Check,
  Columns2,
  FlaskConical,
  GitBranch,
  History,
  ListOrdered,
  SlidersHorizontal,
} from "lucide-react";
import {
  InfoCallout,
  Meter,
  ProductVisual,
  StatusBadge,
  TraceFlow,
} from "../../components/shared";
import { rankCandidates } from "../../scoring";
import type { ExplorerAction } from "../../state";
import type { Candidate, ExplorerState, PublicCase, SandboxValues } from "../../types";

function firstCapturedFact(candidate: Candidate, labels: string[]): string {
  for (const label of labels) {
    const fact = candidate.facts.find((candidateFact) => candidateFact.label === label);
    if (fact) return fact.value;
  }
  return "Not captured";
}

function CandidateComparison({ candidates }: { candidates: Candidate[] }) {
  if (candidates.length !== 2) return null;
  const rows = [
    ["Supported tabletop", firstCapturedFact(candidates[0]!, ["Supported tabletop", "Maximum tabletop", "Supported width"]), firstCapturedFact(candidates[1]!, ["Supported tabletop", "Maximum tabletop", "Supported width"])],
    ["Frame height", firstCapturedFact(candidates[0]!, ["Frame height", "Maximum frame height"]), firstCapturedFact(candidates[1]!, ["Frame height", "Maximum frame height"])],
    ["Load capacity", firstCapturedFact(candidates[0]!, ["Load capacity"]), firstCapturedFact(candidates[1]!, ["Load capacity"])],
    ["Motor configuration", candidates[0]!.stabilitySignals.dualMotor ? "Dual motors" : "Not captured", candidates[1]!.stabilitySignals.dualMotor ? "Dual motors" : "Not captured"],
    ["Distinctive feature", candidates[0]!.features.at(-1) ?? "Not captured", candidates[1]!.features.at(-1) ?? "Not captured"],
  ];

  return (
    <section className="comparison-section" aria-labelledby="comparison-heading">
      <div className="section-toolbar">
        <div><h2 id="comparison-heading"><Columns2 size={18} aria-hidden="true" /> Candidate comparison</h2><p>Only facts retained in the recorded output are shown.</p></div>
      </div>
      <div className="comparison-scroll" role="region" aria-label="Candidate comparison table" tabIndex={0}>
        <table className="comparison-table">
          <thead>
            <tr><th scope="col">Fact</th>{candidates.map((candidate) => <th scope="col" key={candidate.id}>{candidate.brand}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map(([label, first, second]) => (
              <tr key={label}><th scope="row">{label}</th><td>{first}</td><td>{second}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function NumericControl({
  label,
  stateKey,
  value,
  unit,
  min,
  max,
  step,
  dispatch,
}: {
  label: string;
  stateKey: "widthCm" | "depthCm" | "minimumHeightCm";
  value: number;
  unit: "cm" | "in";
  min: number;
  max: number;
  step: number;
  dispatch: Dispatch<ExplorerAction>;
}) {
  const displayValue = unit === "cm" ? value : value / 2.54;
  const displayMin = unit === "cm" ? min : min / 2.54;
  const displayMax = unit === "cm" ? max : max / 2.54;
  const displayStep = unit === "cm" ? step : step / 2.54;
  return (
    <label className="numeric-control">
      <span>{label}</span>
      <span className="number-input-wrap">
        <input
          type="number"
          aria-label={label}
          value={Number(displayValue.toFixed(unit === "cm" ? 0 : 1))}
          min={Number(displayMin.toFixed(1))}
          max={Number(displayMax.toFixed(1))}
          step={Number(displayStep.toFixed(1))}
          onChange={(event) => {
            const raw = Number(event.currentTarget.value);
            if (Number.isFinite(raw)) {
              dispatch({ type: "set-sandbox", key: stateKey, value: unit === "cm" ? raw : raw * 2.54 });
            }
          }}
        />
        <span>{unit}</span>
      </span>
    </label>
  );
}

function PriorityControl({
  label,
  stateKey,
  value,
  dispatch,
}: {
  label: string;
  stateKey: keyof Pick<SandboxValues, "stability" | "exactFit" | "heightReach" | "pcOrganization">;
  value: number;
  dispatch: Dispatch<ExplorerAction>;
}) {
  return (
    <label className="priority-control">
      <span><strong>{label}</strong><output>{value}</output></span>
      <input
        type="range"
        aria-label={label}
        min="0"
        max="5"
        step="1"
        value={value}
        onChange={(event) => dispatch({ type: "set-sandbox", key: stateKey, value: Number(event.currentTarget.value) })}
      />
    </label>
  );
}

export function ResultsStage({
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
  const [replaceCandidateId, setReplaceCandidateId] = useState<string | null>(null);
  const [unit, setUnit] = useState<"cm" | "in">("cm");
  const comparisonCandidates = state.compareIds
    .map((id) => caseData.candidates.find((candidate) => candidate.id === id))
    .filter((candidate): candidate is Candidate => candidate !== undefined);
  const sandboxRanking = useMemo(
    () => rankCandidates(caseData.candidates, state.sandbox),
    [caseData.candidates, state.sandbox],
  );
  const topsky = caseData.candidates.find((candidate) => candidate.id === "candidate-topsky");
  const workspacePrior = caseData.priors.find((prior) => prior.id === "prior-workspace");
  const pcHypothesis = caseData.hypotheses.find((hypothesis) => hypothesis.id === "hyp-pc-organization");

  const toggleCompare = (candidateId: string) => {
    if (state.compareIds.includes(candidateId)) {
      dispatch({ type: "set-compare", ids: state.compareIds.filter((id) => id !== candidateId) });
      return;
    }
    if (state.compareIds.length < 2) {
      dispatch({ type: "set-compare", ids: [...state.compareIds, candidateId] });
      return;
    }
    setReplaceCandidateId(candidateId);
  };

  return (
    <section className="stage-view results-view" aria-labelledby="results-heading">
      <header className="stage-header results-header">
        <div>
          <span className="eyebrow">04 / Recommendation replay</span>
          <h1 id="results-heading" tabIndex={-1}>Results</h1>
          <p>Inspect the immutable recorded ranking, then test a separate fact-based reranker.</p>
        </div>
        <div className="segmented-control" aria-label="Result view">
          <button type="button" className={state.resultMode === "archive" ? "is-active" : ""} aria-pressed={state.resultMode === "archive"} onClick={() => dispatch({ type: "set-result-mode", mode: "archive" })}>
            <History size={15} aria-hidden="true" /> Study replay
          </button>
          <button type="button" className={state.resultMode === "sandbox" ? "is-active" : ""} aria-pressed={state.resultMode === "sandbox"} onClick={() => dispatch({ type: "set-result-mode", mode: "sandbox" })}>
            <SlidersHorizontal size={15} aria-hidden="true" /> Sandbox
          </button>
        </div>
      </header>

      {state.resultMode === "archive" ? (
        <>
          <InfoCallout title="Recorded output is preserved">
            Names, ordering, Amazon links, and explanations below match the captured recommendation response.
          </InfoCallout>

          <div className="ranking-heading">
            <div><ListOrdered size={19} aria-hidden="true" /><div><h2>Recorded Top 5</h2><p>Captured July 5, 2026 · historical listing facts</p></div></div>
            <StatusBadge status="archived-output" />
          </div>

          <div className="ranking-list">
            {caseData.candidates.map((candidate) => {
              const selected = state.selectedCandidateId === candidate.id;
              const compared = state.compareIds.includes(candidate.id);
              return (
                <article className={`candidate-row${selected ? " is-selected" : ""}`} key={candidate.id}>
                  <span className="candidate-rank"><small>Rank</small>{candidate.rank}</span>
                  <ProductVisual candidate={candidate} compact />
                  <button
                    type="button"
                    className="candidate-select"
                    onClick={() => {
                      dispatch({ type: "select-candidate", id: candidate.id });
                      onInspect();
                    }}
                  >
                    <span className="candidate-brand">{candidate.brand}</span>
                    <strong>{candidate.name}</strong>
                    <span>{candidate.archivedExplanation}</span>
                    <span className="candidate-tags">{candidate.features.slice(0, 3).map((feature) => <span key={feature}>{feature}</span>)}</span>
                  </button>
                  <div className="candidate-actions">
                    <label className="compare-toggle">
                      <input type="checkbox" checked={compared} onChange={() => toggleCompare(candidate.id)} />
                      <span><Check size={14} aria-hidden="true" /> Compare</span>
                    </label>
                    <button type="button" className="row-action" onClick={() => {
                      dispatch({ type: "select-candidate", id: candidate.id });
                      onInspect();
                    }}>
                      Inspect <ArrowRight size={15} aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {replaceCandidateId ? (
            <div className="replace-comparison" role="status">
              <div><strong>Comparison already has two candidates</strong><span>Choose one to replace.</span></div>
              {comparisonCandidates.map((candidate) => (
                <button type="button" key={candidate.id} onClick={() => {
                  dispatch({ type: "set-compare", ids: state.compareIds.map((id) => id === candidate.id ? replaceCandidateId : id) });
                  setReplaceCandidateId(null);
                }}>Replace {candidate.brand}</button>
              ))}
              <button type="button" className="text-button" onClick={() => setReplaceCandidateId(null)}>Cancel</button>
            </div>
          ) : null}

          <CandidateComparison candidates={comparisonCandidates} />

          {workspacePrior && pcHypothesis && topsky ? (
            <section className="case-thread" aria-labelledby="case-thread-heading">
              <div className="section-toolbar">
                <div><h2 id="case-thread-heading"><GitBranch size={18} aria-hidden="true" /> Qualitative case thread</h2><p>Why the TOPSKY complement is worth inspecting, without claiming causal uplift.</p></div>
              </div>
              <TraceFlow
                nodes={[
                  { id: "cross-domain", label: "Homelab + workspace signals", meta: "Amazon · YouTube · X", status: "captured" },
                  { id: workspacePrior.id, label: workspacePrior.label, meta: "Cross-domain prior", status: workspacePrior.status },
                  { id: pcHypothesis.id, label: pcHypothesis.label, meta: "Secondary task hypothesis", status: pcHypothesis.status },
                  { id: topsky.id, label: topsky.name, meta: "Exact fit + PC mount", status: topsky.status, active: true },
                ]}
              />
            </section>
          ) : null}
        </>
      ) : (
        <section className="sandbox" aria-labelledby="sandbox-heading">
          <div className="sandbox-intro">
            <div>
              <span className="eyebrow">Client-side exploration</span>
              <h2 id="sandbox-heading"><FlaskConical size={21} aria-hidden="true" /> Constraint sandbox</h2>
              <p>This reranks only the same five recorded candidates from captured facts. It is not a new Tasteprint or Amazon result.</p>
            </div>
            <div className="archived-order" aria-label="Original recorded order">
              <span>Original order</span>
              {caseData.candidates.map((candidate) => <strong key={candidate.id}>{candidate.rank} {candidate.brand}</strong>)}
            </div>
          </div>

          <div className="sandbox-controls">
            <div className="control-section">
              <div className="control-section-heading"><h3>Physical constraints</h3><div className="unit-toggle" aria-label="Measurement unit"><button type="button" className={unit === "cm" ? "is-active" : ""} aria-pressed={unit === "cm"} onClick={() => setUnit("cm")}>cm</button><button type="button" className={unit === "in" ? "is-active" : ""} aria-pressed={unit === "in"} onClick={() => setUnit("in")}>in</button></div></div>
              <div className="numeric-control-grid">
                <NumericControl label="Tabletop width" stateKey="widthCm" value={state.sandbox.widthCm} unit={unit} {...caseData.sandbox.ranges.widthCm} dispatch={dispatch} />
                <NumericControl label="Tabletop depth" stateKey="depthCm" value={state.sandbox.depthCm} unit={unit} {...caseData.sandbox.ranges.depthCm} dispatch={dispatch} />
                <NumericControl label="Minimum frame height" stateKey="minimumHeightCm" value={state.sandbox.minimumHeightCm} unit={unit} {...caseData.sandbox.ranges.minimumHeightCm} dispatch={dispatch} />
              </div>
            </div>
            <div className="control-section priority-section">
              <div className="control-section-heading"><h3>Ranking priorities</h3><span>0 = ignore · 5 = emphasize</span></div>
              <div className="priority-grid">
                <PriorityControl label="Stability signals" stateKey="stability" value={state.sandbox.stability} dispatch={dispatch} />
                <PriorityControl label="Exact tabletop fit" stateKey="exactFit" value={state.sandbox.exactFit} dispatch={dispatch} />
                <PriorityControl label="Height reach" stateKey="heightReach" value={state.sandbox.heightReach} dispatch={dispatch} />
                <PriorityControl label="PC organization" stateKey="pcOrganization" value={state.sandbox.pcOrganization} dispatch={dispatch} />
              </div>
            </div>
          </div>

          <div className="sandbox-results" aria-live="polite">
            <div className="section-toolbar"><div><h3>Deterministic ranking</h3><p>Eligibility is evaluated before score; stable candidate ID breaks ties.</p></div><span className="formula-version">{caseData.sandbox.formulaVersion}</span></div>
            {sandboxRanking.map((result, index) => (
              <article className={`score-row eligibility-${result.eligibility}`} key={result.candidate.id}>
                <span className="score-rank">{index + 1}</span>
                <ProductVisual candidate={result.candidate} compact />
                <div className="score-main">
                  <span className="score-title"><strong>{result.candidate.name}</strong><span className={`eligibility-label eligibility-${result.eligibility}`}>{result.eligibility}</span></span>
                  <p>{result.eligibilityReason}</p>
                  <Meter value={result.score} label={`${result.candidate.brand} deterministic score`} />
                </div>
                <details className="score-details">
                  <summary>Why this rank</summary>
                  <div className="score-popover">
                    {result.components.map((component) => (
                      <div className="component-row" key={component.id}>
                        <span><strong>{component.label}</strong><small>{component.explanation}</small></span>
                        <span>{Math.round(component.value * 100)} × {component.weight}</span>
                      </div>
                    ))}
                    <div className="component-total"><span>Weighted score</span><strong>{Math.round(result.score * 100)}</strong></div>
                    {result.missingFacts.length > 0 ? <p className="missing-facts">Unknown: {result.missingFacts.join(", ")}</p> : null}
                  </div>
                </details>
              </article>
            ))}
          </div>

          <details className="formula-disclosure">
            <summary>How scoring works</summary>
            <p>Known tabletop bounds determine eligibility. The score is the weighted sum of documented motor, leg-stage, load, construction, dimension margin, maximum height, and explicit PC-mount features. Missing facts contribute no hidden optimistic value.</p>
          </details>
        </section>
      )}

      <InfoCallout tone="warning" title="Historical listing context">
        {caseData.disclosure.historical}
      </InfoCallout>
    </section>
  );
}
