export type ArtifactStatus =
  | "captured"
  | "archived-output"
  | "derived"
  | "reconstructed-for-demo";

export type SourceId = "amazon" | "youtube" | "x" | "questionnaire";
export type Confidence = "low" | "medium" | "high";
export type EvidenceRelation = "supports" | "qualifies" | "contradicts";
export type Stage = "signals" | "tasteprint" | "task" | "results";
export type ExplorerView = "intro" | "case";
export type ResultMode = "archive" | "sandbox";

export interface PublicationStatus {
  mode: "preview" | "production";
  consentStatus: "pending-public-web-consent" | "approved-public-demo";
  scopeId: string;
  reviewed: boolean;
}

export interface Disclosure {
  short: string;
  historical: string;
  qualitative: string;
  preview: string;
}

export interface SourceSummary {
  id: SourceId;
  label: string;
  status: "collected" | "self-reported";
  capturedAt: string;
  recordCount: number;
  includedCount: number;
  description: string;
}

export interface EvidenceItem {
  id: string;
  source: SourceId;
  kind: string;
  displayTitle: string;
  sanitizedDetail: string;
  capturedAt: string;
  status: ArtifactStatus;
  role: string;
  provenanceIds: string[];
  relatedPriorIds: string[];
}

export interface ProfilePrior {
  id: string;
  label: string;
  category: string;
  cautiousStatement: string;
  confidence: Confidence;
  scope: string;
  uncertainty: string;
  status: ArtifactStatus;
}

export interface TaskConstraint {
  id: string;
  label: string;
  value: string;
  strength: "hard" | "strong" | "context";
  source: "user-explicit" | "profile-prior";
}

export interface ArchivedTask {
  id: string;
  title: string;
  exactPrompt: string;
  capturedAt: string;
  status: ArtifactStatus;
  constraints: TaskConstraint[];
}

export interface TaskHypothesis {
  id: string;
  label: string;
  statement: string;
  feature: string;
  polarity: "require" | "prefer" | "context";
  strength: "hard" | "strong" | "soft";
  confidence: Confidence;
  sourceClass: "user-explicit" | "profile-derived" | "mixed";
  evidenceSummary: string;
  recommendationUse: string;
  scope: string;
  status: ArtifactStatus;
  priorIds: string[];
}

export interface CandidateFact {
  label: string;
  value: string;
  status: ArtifactStatus;
}

export interface CandidateDimensions {
  widthMinCm: number | null;
  widthMaxCm: number | null;
  depthMinCm: number | null;
  depthMaxCm: number | null;
}

export interface CandidateHeight {
  minCm: number | null;
  maxCm: number | null;
}

export interface StabilitySignals {
  dualMotor: boolean | null;
  threeStage: boolean | null;
  loadLb: number | null;
  reinforcedConstruction: boolean | null;
}

export interface Candidate {
  id: string;
  rank: 1 | 2 | 3 | 4 | 5;
  name: string;
  brand: string;
  amazonUrl: string;
  archivedExplanation: string;
  status: "archived-output";
  dimensions: CandidateDimensions;
  height: CandidateHeight;
  stabilitySignals: StabilitySignals;
  features: string[];
  facts: CandidateFact[];
  concerns: string[];
  limitations: string[];
  hypothesisIds: string[];
  assetId?: string;
}

export interface TraceEdge {
  id: string;
  fromId: string;
  toId: string;
  relation: EvidenceRelation;
  role: "direct" | "corroborating" | "contextual" | "task-fit" | "complementary";
  rationale: string;
  status: ArtifactStatus;
}

export interface AssetMetadata {
  id: string;
  kind: string;
  path: string;
  origin: string;
  capturedAt: string | null;
  transformation: string;
  rightsStatus:
    | "approved-for-public-demo"
    | "local-preview-only"
    | "not-required-interface-generated";
  alt: string;
  width: number;
  height: number;
  checksum: string;
}

export interface ProvenanceRecord {
  id: string;
  sourceType: "profile" | SourceId | "recommendation";
  sanitizedPath: string;
  capturedAt: string;
  selectors: string[];
  sourceFileHash: string;
}

export interface ArtifactLedgerItem {
  id: string;
  label: string;
  status: ArtifactStatus;
  count: number;
  note: string;
}

export interface SandboxValues {
  widthCm: number;
  depthCm: number;
  minimumHeightCm: number;
  stability: number;
  exactFit: number;
  heightReach: number;
  pcOrganization: number;
}

export interface NumericRange {
  min: number;
  max: number;
  step: number;
}

export interface SandboxConfiguration {
  formulaVersion: string;
  defaults: SandboxValues;
  ranges: {
    widthCm: NumericRange;
    depthCm: NumericRange;
    minimumHeightCm: NumericRange;
    priority: NumericRange;
  };
}

export interface PublicCase {
  schemaVersion: "1.0.0";
  caseId: string;
  participantLabel: string;
  stage: "recorded";
  capturedAt: string;
  generatedAt: string;
  publication: PublicationStatus;
  disclosure: Disclosure;
  sources: SourceSummary[];
  evidence: EvidenceItem[];
  priors: ProfilePrior[];
  task: ArchivedTask;
  hypotheses: TaskHypothesis[];
  candidates: Candidate[];
  edges: TraceEdge[];
  assets: AssetMetadata[];
  provenance: ProvenanceRecord[];
  artifactLedger: ArtifactLedgerItem[];
  sandbox: SandboxConfiguration;
  resources: {
    repositoryUrl: string;
    videoUrl: string;
    videoPosterPath: string;
    videoLabel: string;
    videoDuration: string;
    videoHasAudio: boolean;
    captionsAvailable: boolean;
    captionsPath: string;
  };
  integrity: {
    algorithm: "sha256";
    contentHash: string;
    exporterVersion: string;
  };
}

export interface ExplorerState {
  stage: Stage;
  view: ExplorerView;
  sourceFilters: SourceId[];
  selectedEvidenceId: string;
  selectedPriorId: string;
  selectedHypothesisId: string;
  selectedCandidateId: string;
  traceEnabled: boolean;
  compareIds: string[];
  resultMode: ResultMode;
  sandbox: SandboxValues;
}
