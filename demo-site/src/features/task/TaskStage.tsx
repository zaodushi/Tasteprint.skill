import { ArrowRight, Braces, FileText, GitBranch } from "lucide-react";
import type { Dispatch } from "react";
import { InfoCallout, StatusBadge, TraceFlow } from "../../components/shared";
import type { ExplorerAction } from "../../state";
import type { ExplorerState, PublicCase } from "../../types";

export function TaskStage({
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
  const selected = caseData.hypotheses.find((item) => item.id === state.selectedHypothesisId) ?? caseData.hypotheses[0];
  if (!selected) return null;
  const prior = caseData.priors.find((item) => selected.priorIds.includes(item.id));
  const candidate = caseData.candidates.find((item) => item.hypothesisIds.includes(selected.id));

  return (
    <section className="stage-view" aria-labelledby="task-heading">
      <header className="stage-header">
        <div>
          <span className="eyebrow">03 / Request interpretation</span>
          <h1 id="task-heading" tabIndex={-1}>Task</h1>
          <p>Separate what the user said from what the profile cautiously adds.</p>
        </div>
        <StatusBadge status={caseData.task.status} />
      </header>

      <section className="prompt-document" aria-labelledby="prompt-heading">
        <div className="document-gutter"><FileText size={19} aria-hidden="true" /><span>Exact recorded prompt</span></div>
        <div className="document-body">
          <h2 id="prompt-heading">{caseData.task.title}</h2>
          <blockquote>{caseData.task.exactPrompt}</blockquote>
          <span className="document-meta">Captured {caseData.task.capturedAt} · formatting only, wording unchanged</span>
        </div>
      </section>

      <section className="constraint-section" aria-labelledby="constraints-heading">
        <div className="section-toolbar">
          <div><h2 id="constraints-heading"><Braces size={18} aria-hidden="true" /> Parsed constraints</h2><p>Derived structure for inspection; the prompt above remains the recorded request.</p></div>
        </div>
        <div className="constraint-table" role="table" aria-label="Task constraints">
          <div className="constraint-row constraint-head" role="row">
            <span role="columnheader">Constraint</span><span role="columnheader">Value</span><span role="columnheader">Strength</span><span role="columnheader">Source</span>
          </div>
          {caseData.task.constraints.map((constraint) => (
            <div className="constraint-row" role="row" key={constraint.id}>
              <strong role="cell">{constraint.label}</strong>
              <span role="cell">{constraint.value}</span>
              <span role="cell" className={`strength strength-${constraint.strength}`}>{constraint.strength}</span>
              <span role="cell">{constraint.source === "user-explicit" ? "User explicit" : "Profile prior"}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="hypothesis-section" aria-labelledby="hypotheses-heading">
        <div className="section-toolbar">
          <div><h2 id="hypotheses-heading"><GitBranch size={18} aria-hidden="true" /> Task hypotheses</h2><p>Each one states how a constraint or prior may be used in this task.</p></div>
        </div>
        <div className="hypothesis-list">
          {caseData.hypotheses.map((hypothesis) => (
            <button
              type="button"
              key={hypothesis.id}
              className={`hypothesis-row${selected.id === hypothesis.id ? " is-selected" : ""}`}
              onClick={() => {
                dispatch({ type: "select-hypothesis", id: hypothesis.id });
                onInspect();
              }}
            >
              <span className="hypothesis-index">{String(caseData.hypotheses.indexOf(hypothesis) + 1).padStart(2, "0")}</span>
              <span className="hypothesis-main">
                <span className="hypothesis-meta"><span className={`strength strength-${hypothesis.strength}`}>{hypothesis.strength}</span><span>{hypothesis.sourceClass}</span></span>
                <strong>{hypothesis.label}</strong>
                <span>{hypothesis.statement}</span>
              </span>
              <StatusBadge status={hypothesis.status} compact />
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          ))}
        </div>
      </section>

      {prior || candidate ? (
        <div className="trace-panel task-trace">
          <div className="trace-panel-title"><GitBranch size={17} aria-hidden="true" /><div><strong>Selected hypothesis path</strong><span>Profile context and recommendation use remain separate</span></div></div>
          <TraceFlow
            nodes={[
              ...(prior ? [{ id: prior.id, label: prior.label, meta: "Profile prior", status: prior.status }] : []),
              { id: selected.id, label: selected.label, meta: selected.sourceClass, status: selected.status, active: true },
              ...(candidate ? [{ id: candidate.id, label: candidate.name, meta: `Recorded rank ${candidate.rank}`, status: candidate.status }] : []),
            ]}
          />
        </div>
      ) : null}

      <InfoCallout tone="warning" title="Qualitative case, not an uplift result">
        This path makes a recommendation inspectable. It does not show that cross-domain evidence caused the rank or improved satisfaction.
      </InfoCallout>
    </section>
  );
}
