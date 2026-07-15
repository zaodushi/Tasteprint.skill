import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../../src/App";
import { publicCaseResult } from "../../src/data/case";

if (!publicCaseResult.data) throw publicCaseResult.error;
const caseData = publicCaseResult.data;

function openCasePath() {
  window.history.replaceState(null, "", "/?view=case");
}

describe("Evidence Explorer", () => {
  beforeEach(() => window.history.replaceState(null, "", "/"));

  it("opens with the recorded interaction and hands off to the Case path", async () => {
    const user = userEvent.setup();
    render(<App caseData={caseData} />);

    expect(screen.getByRole("heading", { name: "Standing desk recommendation", level: 1 })).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent(/No live account access|User1|Participant 01/);
    expect(screen.queryByRole("button", { name: /audit/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Show Recommendation scene" }));
    expect(screen.getByRole("table", { name: "Recorded five-product recommendation" })).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /^Open .* on Amazon$/ })).toHaveLength(5);

    await user.click(screen.getByRole("button", { name: "Explore why these fit" }));
    expect(screen.getByRole("heading", { name: "Signals", level: 1 })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Replay the agent demonstration" }));
    expect(screen.getByRole("heading", { name: "Standing desk recommendation", level: 1 })).toBeInTheDocument();
  });

  it("navigates the reviewer path and preserves safe external-link attributes", async () => {
    const user = userEvent.setup();
    openCasePath();
    render(<App caseData={caseData} />);

    expect(screen.getByRole("heading", { name: "Signals", level: 1 })).toBeInTheDocument();
    const resultsStage = document.querySelectorAll<HTMLButtonElement>(".stage-button")[3];
    if (!resultsStage) throw new Error("Results stage button not found");
    await user.click(resultsStage);
    expect(screen.getByRole("heading", { name: "Results", level: 1 })).toBeInTheDocument();

    const historicalLink = screen.getByRole("link", { name: /Open historical Amazon link/i });
    expect(historicalLink).toHaveAttribute("target", "_blank");
    expect(historicalLink).toHaveAttribute("rel", "noopener noreferrer");
    expect(historicalLink).toHaveAttribute("referrerpolicy", "no-referrer");
  });

  it("shows a recoverable empty state when every source is hidden", async () => {
    const user = userEvent.setup();
    openCasePath();
    const { container } = render(<App caseData={caseData} />);

    const sourceButtons = container.querySelectorAll<HTMLButtonElement>(".source-summary");
    expect(sourceButtons).toHaveLength(caseData.sources.length);
    for (const sourceButton of sourceButtons) {
      await user.click(sourceButton);
    }
    expect(screen.getByRole("heading", { name: "No sources are visible" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Restore all sources" }));
    expect(screen.queryByRole("heading", { name: "No sources are visible" })).not.toBeInTheDocument();
  });

  it("limits comparison to two and offers an explicit replacement flow", async () => {
    const user = userEvent.setup();
    openCasePath();
    const { container } = render(<App caseData={caseData} />);
    const resultsStage = container.querySelectorAll<HTMLButtonElement>(".stage-button")[3];
    if (!resultsStage) throw new Error("Results stage button not found");
    await user.click(resultsStage);

    const ranking = container.querySelector(".ranking-list");
    if (!(ranking instanceof HTMLElement)) throw new Error("Ranking fixture not found");
    const controls = within(ranking).getAllByRole("checkbox");
    await user.click(controls[0]!);
    await user.click(controls[1]!);
    await user.click(controls[2]!);

    expect(screen.getByText("Comparison already has two candidates")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /^Replace / })).toHaveLength(2);
  });

  it("converts sandbox dimensions without changing the recorded candidates", async () => {
    const user = userEvent.setup();
    openCasePath();
    const { container } = render(<App caseData={caseData} />);
    const resultsStage = container.querySelectorAll<HTMLButtonElement>(".stage-button")[3];
    if (!resultsStage) throw new Error("Results stage button not found");
    await user.click(resultsStage);
    await user.click(screen.getByRole("button", { name: "Sandbox" }));
    await user.click(screen.getByRole("button", { name: "in" }));

    expect(screen.getByRole("spinbutton", { name: "Tabletop width" })).toHaveValue(70.9);
    expect(screen.getAllByText(/UPLIFT/).length).toBeGreaterThan(0);
    expect(caseData.candidates.map(({ rank }) => rank)).toEqual([1, 2, 3, 4, 5]);
  });

  it("treats the compact inspector as a modal and returns focus on close", async () => {
    const user = userEvent.setup();
    vi.mocked(window.matchMedia).mockImplementation((query: string) => ({
      matches: query.includes("max-width"),
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
    openCasePath();
    render(<App caseData={caseData} />);

    const evidenceTrigger = document.querySelector<HTMLButtonElement>(".evidence-select");
    if (!evidenceTrigger) throw new Error("Evidence trigger not found");
    evidenceTrigger.focus();
    await user.click(evidenceTrigger);
    const dialog = screen.getByRole("dialog", { name: "Signal details" });
    await waitFor(() => expect(within(dialog).getByRole("heading", { name: "Signal" })).toHaveFocus());

    await user.keyboard("{Escape}");
    await waitFor(() => expect(dialog).toHaveAttribute("aria-hidden", "true"));
    expect(evidenceTrigger).toHaveFocus();
  });
});
