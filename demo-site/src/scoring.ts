import type { Candidate, SandboxValues } from "./types";

export type Eligibility = "eligible" | "unknown" | "ineligible";

export interface ScoreComponent {
  id: "stability" | "exactFit" | "heightReach" | "pcOrganization";
  label: string;
  value: number;
  weight: number;
  contribution: number;
  known: boolean;
  explanation: string;
}

export interface CandidateScore {
  candidate: Candidate;
  eligibility: Eligibility;
  eligibilityReason: string;
  score: number;
  components: ScoreComponent[];
  missingFacts: string[];
}

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

function dimensionWithin(value: number, min: number | null, max: number | null): boolean | null {
  if (min !== null && value < min - 0.01) return false;
  if (max !== null && value > max + 0.01) return false;
  if (min === null && max === null) return null;
  return true;
}

function exactDimensionScore(
  value: number,
  min: number | null,
  max: number | null,
): { score: number; known: boolean } {
  if (max === null) return { score: 0, known: false };
  const span = min === null ? Math.max(max * 0.5, 1) : Math.max(max - min, 1);
  const margin = Math.abs(max - value);
  return { score: clamp01(1 - margin / span), known: true };
}

function stabilityScore(candidate: Candidate): { score: number; missing: string[] } {
  const signals = candidate.stabilitySignals;
  const missing: string[] = [];
  let score = 0;

  if (signals.dualMotor === true) score += 0.35;
  if (signals.dualMotor === null) missing.push("motor configuration");
  if (signals.threeStage === true) score += 0.25;
  if (signals.threeStage === null) missing.push("leg-stage count");
  if (signals.loadLb !== null) score += clamp01((signals.loadLb - 200) / 155) * 0.25;
  else missing.push("load capacity");
  if (signals.reinforcedConstruction === true) score += 0.15;
  if (signals.reinforcedConstruction === null) missing.push("structural material");

  return { score: clamp01(score), missing };
}

function fitScore(candidate: Candidate, values: SandboxValues) {
  const widthFit = dimensionWithin(
    values.widthCm,
    candidate.dimensions.widthMinCm,
    candidate.dimensions.widthMaxCm,
  );
  const depthFit = dimensionWithin(
    values.depthCm,
    candidate.dimensions.depthMinCm,
    candidate.dimensions.depthMaxCm,
  );
  const widthScore = exactDimensionScore(
    values.widthCm,
    candidate.dimensions.widthMinCm,
    candidate.dimensions.widthMaxCm,
  );
  const depthScore = exactDimensionScore(
    values.depthCm,
    candidate.dimensions.depthMinCm,
    candidate.dimensions.depthMaxCm,
  );
  const knownCount = Number(widthScore.known) + Number(depthScore.known);
  const score = ((widthScore.score + depthScore.score) / 2) * (knownCount / 2);

  if (widthFit === false || depthFit === false) {
    return {
      score,
      known: knownCount === 2,
      eligibility: "ineligible" as const,
      reason: "A captured tabletop bound does not include the selected dimensions.",
      missing: [
        ...(widthScore.known ? [] : ["supported tabletop width"]),
        ...(depthScore.known ? [] : ["supported tabletop depth"]),
      ],
    };
  }
  if (widthFit === null || depthFit === null) {
    return {
      score,
      known: false,
      eligibility: "unknown" as const,
      reason: "The recorded output does not contain enough dimensional facts for a complete fit check.",
      missing: [
        ...(widthFit === null ? ["supported tabletop width"] : []),
        ...(depthFit === null ? ["supported tabletop depth"] : []),
      ],
    };
  }
  return {
    score,
    known: knownCount === 2,
    eligibility: "eligible" as const,
    reason: "The selected dimensions fall within the captured tabletop bounds.",
    missing: [],
  };
}

export function scoreCandidate(candidate: Candidate, values: SandboxValues): CandidateScore {
  const fit = fitScore(candidate, values);
  const stability = stabilityScore(candidate);
  const maxHeight = candidate.height.maxCm;
  const heightKnown = maxHeight !== null;
  const heightScore = maxHeight === null ? 0 : clamp01((maxHeight - values.minimumHeightCm) / 12);
  const pcFeature = candidate.features.some((feature) => /under-desk pc mount/i.test(feature));
  const weightTotal = values.stability + values.exactFit + values.heightReach + values.pcOrganization;
  const denominator = weightTotal === 0 ? 1 : weightTotal;

  const components: ScoreComponent[] = [
    {
      id: "stability",
      label: "Stability signals",
      value: stability.score,
      weight: values.stability,
      contribution: (stability.score * values.stability) / denominator,
      known: stability.missing.length === 0,
      explanation: "Dual motors, three-stage legs, captured load, and documented construction only.",
    },
    {
      id: "exactFit",
      label: "Tabletop fit",
      value: fit.score,
      weight: values.exactFit,
      contribution: (fit.score * values.exactFit) / denominator,
      known: fit.known,
      explanation: "Closer captured maximum dimensions score higher; missing bounds reduce the component.",
    },
    {
      id: "heightReach",
      label: "Height reach",
      value: heightScore,
      weight: values.heightReach,
      contribution: (heightScore * values.heightReach) / denominator,
      known: heightKnown,
      explanation: "Captured maximum height is compared with the selected minimum frame height.",
    },
    {
      id: "pcOrganization",
      label: "PC organization",
      value: pcFeature ? 1 : 0,
      weight: values.pcOrganization,
      contribution: ((pcFeature ? 1 : 0) * values.pcOrganization) / denominator,
      known: true,
      explanation: "One only when the recorded output explicitly names an integrated PC-organization feature.",
    },
  ];

  return {
    candidate,
    eligibility: fit.eligibility,
    eligibilityReason: fit.reason,
    score: components.reduce((sum, component) => sum + component.contribution, 0),
    components,
    missingFacts: [...new Set([...fit.missing, ...stability.missing, ...(heightKnown ? [] : ["maximum height"])])],
  };
}

export function rankCandidates(candidates: Candidate[], values: SandboxValues): CandidateScore[] {
  const eligibilityOrder: Record<Eligibility, number> = { eligible: 0, unknown: 1, ineligible: 2 };
  return candidates
    .map((candidate) => scoreCandidate(candidate, values))
    .sort((left, right) => {
      const eligibilityDifference = eligibilityOrder[left.eligibility] - eligibilityOrder[right.eligibility];
      if (eligibilityDifference !== 0) return eligibilityDifference;
      const scoreDifference = right.score - left.score;
      if (Math.abs(scoreDifference) > 0.000001) return scoreDifference;
      return left.candidate.id.localeCompare(right.candidate.id);
    });
}
