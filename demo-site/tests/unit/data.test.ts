import { describe, expect, it } from "vitest";
import caseDocument from "../../src/data/generated/standing-desk-case.public.json";
import { PublicCaseValidationError, validatePublicCase } from "../../src/data/case";

describe("public case runtime validation", () => {
  it("accepts the generated public artifact", () => {
    expect(validatePublicCase(caseDocument).caseId).toBe("standing-desk-recommendation-case");
  });

  it("rejects an edge that points outside the public artifact", () => {
    const invalid = structuredClone(caseDocument);
    invalid.edges[0]!.toId = "private-node";
    expect(() => validatePublicCase(invalid)).toThrow(PublicCaseValidationError);
  });

  it("rejects duplicate public IDs and incomplete archived rankings", () => {
    const duplicate = structuredClone(caseDocument);
    duplicate.priors[0]!.id = duplicate.evidence[0]!.id;
    expect(() => validatePublicCase(duplicate)).toThrow(/Duplicate public case ID/);

    const incomplete = structuredClone(caseDocument);
    incomplete.candidates.pop();
    expect(() => validatePublicCase(incomplete)).toThrow(/exactly five candidates/);
  });
});
