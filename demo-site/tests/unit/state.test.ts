import { describe, expect, it } from "vitest";
import { publicCaseResult } from "../../src/data/case";
import {
  createDefaultState,
  explorerReducer,
  isModifiedState,
  parseExplorerState,
  serializeExplorerState,
} from "../../src/state";

if (!publicCaseResult.data) throw publicCaseResult.error;
const caseData = publicCaseResult.data;

describe("explorer URL state", () => {
  it("uses the replay for a bare route and opens valid Case path deep links directly", () => {
    expect(parseExplorerState("", caseData).view).toBe("intro");
    expect(parseExplorerState("?view=case", caseData).view).toBe("case");
    expect(parseExplorerState("?stage=results", caseData)).toMatchObject({ view: "case", stage: "results" });
    expect(parseExplorerState("?view=audit", caseData).view).toBe("intro");
    expect(serializeExplorerState(createDefaultState(caseData), caseData)).toBe(window.location.pathname);
  });

  it("round-trips reviewer-visible state", () => {
    const state = parseExplorerState(
      "?stage=results&sources=amazon,x&candidate=candidate-topsky&trace=1&compare=candidate-uplift,candidate-topsky&mode=sandbox&width=170&pc=5",
      caseData,
    );
    const serialized = serializeExplorerState(state, caseData);
    const restored = parseExplorerState(serialized, caseData);

    expect(restored).toEqual(state);
  });

  it("sanitizes unknown IDs, enums, and out-of-range numbers", () => {
    const state = parseExplorerState(
      "?stage=unknown&sources=amazon,unknown&candidate=not-real&mode=live&width=999&depth=-1&stability=99",
      caseData,
    );

    expect(state.stage).toBe("signals");
    expect(state.sourceFilters).toEqual(["amazon"]);
    expect(state.selectedCandidateId).toBe(caseData.candidates[0]?.id);
    expect(state.resultMode).toBe("archive");
    expect(state.sandbox.widthCm).toBe(caseData.sandbox.ranges.widthCm.max);
    expect(state.sandbox.depthCm).toBe(caseData.sandbox.ranges.depthCm.min);
    expect(state.sandbox.stability).toBe(caseData.sandbox.ranges.priority.max);
  });
});

describe("explorer reducer", () => {
  it("enters the Case path when a stage is selected from the replay", () => {
    const state = explorerReducer(createDefaultState(caseData), { type: "set-stage", stage: "signals" });
    expect(state.view).toBe("case");
  });

  it("preserves canonical source order and limits comparison to two candidates", () => {
    const defaults = createDefaultState(caseData);
    const filtered = explorerReducer(defaults, { type: "set-sources", sources: ["x", "amazon"] });
    const compared = explorerReducer(filtered, {
      type: "set-compare",
      ids: ["candidate-uplift", "candidate-vivo", "candidate-topsky"],
    });

    expect(filtered.sourceFilters).toEqual(["amazon", "x"]);
    expect(compared.compareIds).toEqual(["candidate-uplift", "candidate-vivo"]);
  });

  it("treats comparison and sandbox edits as reset-worthy", () => {
    const defaults = createDefaultState(caseData);
    expect(isModifiedState(defaults, caseData)).toBe(false);
    expect(isModifiedState({ ...defaults, compareIds: ["candidate-uplift"] }, caseData)).toBe(true);
    expect(isModifiedState({
      ...defaults,
      sandbox: { ...defaults.sandbox, exactFit: defaults.sandbox.exactFit + 1 },
    }, caseData)).toBe(true);
  });
});
