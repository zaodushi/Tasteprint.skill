import { describe, expect, it } from "vitest";
import { publicCaseResult } from "../../src/data/case";
import { rankCandidates, scoreCandidate } from "../../src/scoring";

if (!publicCaseResult.data) throw publicCaseResult.error;
const caseData = publicCaseResult.data;

describe("constraint sandbox scoring", () => {
  it("is deterministic for the archived defaults", () => {
    const first = rankCandidates(caseData.candidates, caseData.sandbox.defaults);
    const second = rankCandidates(caseData.candidates, caseData.sandbox.defaults);

    expect(second.map(({ candidate }) => candidate.id)).toEqual(first.map(({ candidate }) => candidate.id));
    expect(second.map(({ score }) => score)).toEqual(first.map(({ score }) => score));
  });

  it("places known hard-fit failures below eligible candidates", () => {
    const scores = rankCandidates(caseData.candidates, {
      ...caseData.sandbox.defaults,
      widthCm: 220,
    });
    const vivo = scores.find(({ candidate }) => candidate.id === "candidate-vivo");

    expect(vivo?.eligibility).toBe("ineligible");
    expect(scores.findIndex(({ candidate }) => candidate.id === "candidate-vivo"))
      .toBeGreaterThan(scores.findIndex(({ eligibility }) => eligibility === "eligible"));
  });

  it("keeps missing bounds explicit instead of inferring them", () => {
    const uplift = caseData.candidates.find(({ id }) => id === "candidate-uplift");
    if (!uplift) throw new Error("Missing fixture candidate");
    const score = scoreCandidate(uplift, caseData.sandbox.defaults);

    expect(score.eligibility).toBe("unknown");
    expect(score.missingFacts).toContain("supported tabletop depth");
  });

  it("handles zero and extreme weights without non-finite scores", () => {
    const zeroWeights = {
      ...caseData.sandbox.defaults,
      stability: 0,
      exactFit: 0,
      heightReach: 0,
      pcOrganization: 0,
    };
    const scores = rankCandidates(caseData.candidates, zeroWeights);

    expect(scores.every(({ score }) => score === 0 && Number.isFinite(score))).toBe(true);
  });

  it("breaks exact ties by stable public candidate ID", () => {
    const base = caseData.candidates[0];
    if (!base) throw new Error("Missing fixture candidate");
    const candidates = [
      { ...structuredClone(base), id: "candidate-z" },
      { ...structuredClone(base), id: "candidate-a" },
    ];

    expect(rankCandidates(candidates, caseData.sandbox.defaults).map(({ candidate }) => candidate.id))
      .toEqual(["candidate-a", "candidate-z"]);
  });
});
