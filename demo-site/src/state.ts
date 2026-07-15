import type {
  ExplorerState,
  PublicCase,
  ResultMode,
  SandboxValues,
  SourceId,
  Stage,
} from "./types";

const STAGES: Stage[] = ["signals", "tasteprint", "task", "results"];
const SOURCES: SourceId[] = ["amazon", "youtube", "x", "questionnaire"];
const RESULT_MODES: ResultMode[] = ["archive", "sandbox"];

export type ExplorerAction =
  | { type: "set-stage"; stage: Stage }
  | { type: "set-view"; view: ExplorerState["view"] }
  | { type: "toggle-source"; source: SourceId }
  | { type: "set-sources"; sources: SourceId[] }
  | { type: "select-evidence"; id: string }
  | { type: "select-prior"; id: string }
  | { type: "select-hypothesis"; id: string }
  | { type: "select-candidate"; id: string }
  | { type: "set-trace"; enabled: boolean }
  | { type: "set-compare"; ids: string[] }
  | { type: "set-result-mode"; mode: ResultMode }
  | { type: "set-sandbox"; key: keyof SandboxValues; value: number }
  | { type: "replace-state"; state: ExplorerState }
  | { type: "reset"; state: ExplorerState };

export function createDefaultState(caseData: PublicCase): ExplorerState {
  const firstEvidence = caseData.evidence[0];
  const firstPrior = caseData.priors[0];
  const firstHypothesis = caseData.hypotheses[0];
  const firstCandidate = caseData.candidates[0];
  if (!firstEvidence || !firstPrior || !firstHypothesis || !firstCandidate) {
    throw new Error("The public case is missing required default records.");
  }

  return {
    stage: "signals",
    view: "intro",
    sourceFilters: [...SOURCES],
    selectedEvidenceId: firstEvidence.id,
    selectedPriorId: firstPrior.id,
    selectedHypothesisId: firstHypothesis.id,
    selectedCandidateId: firstCandidate.id,
    traceEnabled: false,
    compareIds: [],
    resultMode: "archive",
    sandbox: { ...caseData.sandbox.defaults },
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function sanitizeSandbox(
  values: { [Key in keyof SandboxValues]: number | undefined },
  caseData: PublicCase,
): SandboxValues {
  const defaults = caseData.sandbox.defaults;
  const ranges = caseData.sandbox.ranges;
  const numberOrDefault = (value: number | undefined, fallback: number): number =>
    Number.isFinite(value) ? (value as number) : fallback;

  return {
    widthCm: clamp(numberOrDefault(values.widthCm, defaults.widthCm), ranges.widthCm.min, ranges.widthCm.max),
    depthCm: clamp(numberOrDefault(values.depthCm, defaults.depthCm), ranges.depthCm.min, ranges.depthCm.max),
    minimumHeightCm: clamp(
      numberOrDefault(values.minimumHeightCm, defaults.minimumHeightCm),
      ranges.minimumHeightCm.min,
      ranges.minimumHeightCm.max,
    ),
    stability: clamp(numberOrDefault(values.stability, defaults.stability), ranges.priority.min, ranges.priority.max),
    exactFit: clamp(numberOrDefault(values.exactFit, defaults.exactFit), ranges.priority.min, ranges.priority.max),
    heightReach: clamp(
      numberOrDefault(values.heightReach, defaults.heightReach),
      ranges.priority.min,
      ranges.priority.max,
    ),
    pcOrganization: clamp(
      numberOrDefault(values.pcOrganization, defaults.pcOrganization),
      ranges.priority.min,
      ranges.priority.max,
    ),
  };
}

export function explorerReducer(state: ExplorerState, action: ExplorerAction): ExplorerState {
  switch (action.type) {
    case "set-stage":
      return { ...state, stage: action.stage, view: "case" };
    case "set-view":
      return { ...state, view: action.view };
    case "toggle-source": {
      const enabled = state.sourceFilters.includes(action.source);
      const next = enabled
        ? state.sourceFilters.filter((source) => source !== action.source)
        : SOURCES.filter((source) => [...state.sourceFilters, action.source].includes(source));
      return { ...state, sourceFilters: next };
    }
    case "set-sources":
      return { ...state, sourceFilters: SOURCES.filter((source) => action.sources.includes(source)) };
    case "select-evidence":
      return { ...state, selectedEvidenceId: action.id };
    case "select-prior":
      return { ...state, selectedPriorId: action.id };
    case "select-hypothesis":
      return { ...state, selectedHypothesisId: action.id };
    case "select-candidate":
      return { ...state, selectedCandidateId: action.id };
    case "set-trace":
      return { ...state, traceEnabled: action.enabled };
    case "set-compare":
      return { ...state, compareIds: action.ids.slice(0, 2) };
    case "set-result-mode":
      return { ...state, resultMode: action.mode };
    case "set-sandbox":
      return { ...state, sandbox: { ...state.sandbox, [action.key]: action.value } };
    case "replace-state":
    case "reset":
      return action.state;
  }
}

function validId(id: string | null, validIds: Set<string>, fallback: string): string {
  return id && validIds.has(id) ? id : fallback;
}

function parseNumber(params: URLSearchParams, key: string): number | undefined {
  const raw = params.get(key);
  if (raw === null || raw.trim() === "") return undefined;
  const value = Number(raw);
  return Number.isFinite(value) ? value : undefined;
}

export function parseExplorerState(search: string, caseData: PublicCase): ExplorerState {
  const defaults = createDefaultState(caseData);
  const params = new URLSearchParams(search);
  const stageParam = params.get("stage") as Stage | null;
  const modeParam = params.get("mode") as ResultMode | null;
  const sourceParam = params.get("sources");
  const sourceFilters = sourceParam === null
    ? defaults.sourceFilters
    : SOURCES.filter((source) => sourceParam.split(",").includes(source));
  const caseParameters = [
    "stage",
    "sources",
    "item",
    "prior",
    "hypothesis",
    "candidate",
    "trace",
    "compare",
    "mode",
    "width",
    "depth",
    "minHeight",
    "stability",
    "fit",
    "height",
    "pc",
  ];
  const opensCase = params.get("view") === "case" || caseParameters.some((key) => params.has(key));

  return {
    stage: stageParam && STAGES.includes(stageParam) ? stageParam : defaults.stage,
    view: opensCase ? "case" : "intro",
    sourceFilters,
    selectedEvidenceId: validId(
      params.get("item"),
      new Set(caseData.evidence.map(({ id }) => id)),
      defaults.selectedEvidenceId,
    ),
    selectedPriorId: validId(
      params.get("prior"),
      new Set(caseData.priors.map(({ id }) => id)),
      defaults.selectedPriorId,
    ),
    selectedHypothesisId: validId(
      params.get("hypothesis"),
      new Set(caseData.hypotheses.map(({ id }) => id)),
      defaults.selectedHypothesisId,
    ),
    selectedCandidateId: validId(
      params.get("candidate"),
      new Set(caseData.candidates.map(({ id }) => id)),
      defaults.selectedCandidateId,
    ),
    traceEnabled: params.get("trace") === "1",
    compareIds: (params.get("compare") ?? "")
      .split(",")
      .filter((id) => caseData.candidates.some((candidate) => candidate.id === id))
      .slice(0, 2),
    resultMode: modeParam && RESULT_MODES.includes(modeParam) ? modeParam : defaults.resultMode,
    sandbox: sanitizeSandbox(
      {
        widthCm: parseNumber(params, "width"),
        depthCm: parseNumber(params, "depth"),
        minimumHeightCm: parseNumber(params, "minHeight"),
        stability: parseNumber(params, "stability"),
        exactFit: parseNumber(params, "fit"),
        heightReach: parseNumber(params, "height"),
        pcOrganization: parseNumber(params, "pc"),
      },
      caseData,
    ),
  };
}

function differs(left: number, right: number): boolean {
  return Math.abs(left - right) > 0.0001;
}

export function serializeExplorerState(state: ExplorerState, caseData: PublicCase): string {
  const defaults = createDefaultState(caseData);
  if (state.view === "intro") return window.location.pathname;

  const params = new URLSearchParams();
  params.set("view", "case");
  if (state.stage !== defaults.stage) params.set("stage", state.stage);
  if (state.sourceFilters.length !== SOURCES.length) params.set("sources", state.sourceFilters.join(","));
  if (state.selectedEvidenceId !== defaults.selectedEvidenceId) params.set("item", state.selectedEvidenceId);
  if (state.selectedPriorId !== defaults.selectedPriorId) params.set("prior", state.selectedPriorId);
  if (state.selectedHypothesisId !== defaults.selectedHypothesisId) {
    params.set("hypothesis", state.selectedHypothesisId);
  }
  if (state.selectedCandidateId !== defaults.selectedCandidateId) {
    params.set("candidate", state.selectedCandidateId);
  }
  if (state.traceEnabled) params.set("trace", "1");
  if (state.compareIds.length > 0) params.set("compare", state.compareIds.join(","));
  if (state.resultMode !== defaults.resultMode) params.set("mode", state.resultMode);

  const sandboxKeys: Array<[keyof SandboxValues, string]> = [
    ["widthCm", "width"],
    ["depthCm", "depth"],
    ["minimumHeightCm", "minHeight"],
    ["stability", "stability"],
    ["exactFit", "fit"],
    ["heightReach", "height"],
    ["pcOrganization", "pc"],
  ];
  for (const [key, queryKey] of sandboxKeys) {
    if (differs(state.sandbox[key], defaults.sandbox[key])) {
      params.set(queryKey, String(state.sandbox[key]));
    }
  }

  const query = params.toString();
  return query ? `?${query}` : window.location.pathname;
}

export function isModifiedState(state: ExplorerState, caseData: PublicCase): boolean {
  const defaults = createDefaultState(caseData);
  return (
    state.compareIds.length > 0 ||
    state.resultMode !== defaults.resultMode ||
    (Object.keys(defaults.sandbox) as Array<keyof SandboxValues>).some((key) =>
      differs(state.sandbox[key], defaults.sandbox[key]),
    )
  );
}
