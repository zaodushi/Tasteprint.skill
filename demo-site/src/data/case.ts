import caseDocument from "./generated/standing-desk-case.public.json";
import type { PublicCase } from "../types";

export class PublicCaseValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PublicCaseValidationError";
  }
}

function assertArray(value: unknown, label: string): asserts value is unknown[] {
  if (!Array.isArray(value)) {
    throw new PublicCaseValidationError(`${label} must be an array.`);
  }
}

export function validatePublicCase(value: unknown): PublicCase {
  if (!value || typeof value !== "object") {
    throw new PublicCaseValidationError("The public case must be an object.");
  }

  const candidate = value as Record<string, unknown>;
  if (candidate.schemaVersion !== "1.0.0") {
    throw new PublicCaseValidationError("This build supports public case schema 1.0.0 only.");
  }
  if (candidate.stage !== "recorded" || typeof candidate.caseId !== "string") {
    throw new PublicCaseValidationError("The public case identity is invalid.");
  }

  for (const key of ["sources", "evidence", "priors", "hypotheses", "candidates", "edges"] as const) {
    assertArray(candidate[key], key);
  }
  const evidence = candidate.evidence as unknown[];
  const priors = candidate.priors as unknown[];
  const hypotheses = candidate.hypotheses as unknown[];
  const candidates = candidate.candidates as unknown[];
  const edges = candidate.edges as unknown[];

  if (candidates.length !== 5) {
    throw new PublicCaseValidationError("The recorded case must contain exactly five candidates.");
  }

  const ids = new Set<string>();
  for (const group of [evidence, priors, hypotheses, candidates]) {
    for (const record of group) {
      if (!record || typeof record !== "object" || typeof (record as Record<string, unknown>).id !== "string") {
        throw new PublicCaseValidationError("A public case record is missing a stable ID.");
      }
      const id = (record as { id: string }).id;
      if (ids.has(id)) {
        throw new PublicCaseValidationError(`Duplicate public case ID: ${id}`);
      }
      ids.add(id);
    }
  }

  for (const edge of edges) {
    if (!edge || typeof edge !== "object") {
      throw new PublicCaseValidationError("A trace edge is invalid.");
    }
    const { fromId, toId } = edge as { fromId?: unknown; toId?: unknown };
    if (typeof fromId !== "string" || typeof toId !== "string") {
      throw new PublicCaseValidationError("A trace edge is missing an endpoint.");
    }
    if (!ids.has(fromId) || !ids.has(toId)) {
      throw new PublicCaseValidationError("A trace edge references an unknown node.");
    }
  }

  return value as PublicCase;
}

export const publicCaseResult: { data: PublicCase; error: null } | { data: null; error: Error } = (() => {
  try {
    return { data: validatePublicCase(caseDocument), error: null };
  } catch (error) {
    return {
      data: null,
      error: error instanceof Error ? error : new PublicCaseValidationError("Unknown case validation error."),
    };
  }
})();
