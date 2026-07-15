import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import type { Dispatch } from "react";
import { AppHeader, InspectorShell, MobileStageNav, SourceRail } from "./components/AppChrome";
import { SelectionInspector } from "./components/SelectionInspector";
import { IntroExperience } from "./features/intro/IntroExperience";
import { ResultsStage } from "./features/results/ResultsStage";
import { SignalsStage } from "./features/signals/SignalsStage";
import { TaskStage } from "./features/task/TaskStage";
import { TasteprintStage } from "./features/tasteprint/TasteprintStage";
import {
  createDefaultState,
  explorerReducer,
  isModifiedState,
  parseExplorerState,
  serializeExplorerState,
} from "./state";
import type { ExplorerAction } from "./state";
import type { PublicCase } from "./types";

function useCompactLayout() {
  const query = "(max-width: 1050px)";
  const [compact, setCompact] = useState(() => window.matchMedia(query).matches);

  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setCompact(media.matches);
    media.addEventListener("change", update);
    update();
    return () => media.removeEventListener("change", update);
  }, []);

  return compact;
}

export function App({ caseData }: { caseData: PublicCase }) {
  const [state, baseDispatch] = useReducer(
    explorerReducer,
    caseData,
    (data) => parseExplorerState(window.location.search, data),
  );
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const compactLayout = useCompactLayout();
  const historyMode = useRef<"push" | "replace">("replace");
  const popstateUpdate = useRef(false);

  const dispatch: Dispatch<ExplorerAction> = useCallback((action) => {
    historyMode.current = action.type === "set-sandbox" || action.type === "set-compare" ? "replace" : "push";
    baseDispatch(action);
    if (action.type === "set-stage" || action.type === "set-view") {
      const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
      window.requestAnimationFrame(() => window.scrollTo({ top: 0, behavior }));
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      popstateUpdate.current = true;
      baseDispatch({ type: "replace-state", state: parseExplorerState(window.location.search, caseData) });
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [caseData]);

  useEffect(() => {
    const serialized = serializeExplorerState(state, caseData);
    const target = serialized.startsWith("?") ? `${window.location.pathname}${serialized}` : serialized;
    const current = `${window.location.pathname}${window.location.search}`;
    if (target === current) {
      popstateUpdate.current = false;
      return;
    }
    if (popstateUpdate.current || historyMode.current === "replace") {
      window.history.replaceState(null, "", target);
    } else {
      window.history.pushState(null, "", target);
    }
    popstateUpdate.current = false;
    historyMode.current = "replace";
  }, [caseData, state]);

  useEffect(() => {
    const heading = document.querySelector<HTMLElement>(state.view === "intro" ? "#intro-heading" : `#${state.stage}-heading`);
    heading?.focus({ preventScroll: true });
  }, [state.stage, state.view]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && inspectorOpen) setInspectorOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [inspectorOpen]);

  const inspectorTitle = useMemo(() => {
    if (state.stage === "signals") return "Signal";
    if (state.stage === "tasteprint") return "Profile prior";
    if (state.stage === "task") return "Task hypothesis";
    return "Candidate";
  }, [state.stage]);

  const reset = () => {
    if (isModifiedState(state, caseData) && !window.confirm("Reset comparison and sandbox controls to the recorded case defaults?")) {
      return;
    }
    dispatch({ type: "reset", state: { ...createDefaultState(caseData), view: "case" } });
    setInspectorOpen(false);
  };

  const replayIntro = () => {
    dispatch({ type: "set-view", view: "intro" });
    setInspectorOpen(false);
  };

  const exploreCase = () => {
    dispatch({ type: "set-stage", stage: "signals" });
    setInspectorOpen(false);
  };

  const stage = (() => {
    const common = { caseData, state, dispatch, onInspect: () => setInspectorOpen(true) };
    switch (state.stage) {
      case "signals":
        return <SignalsStage {...common} />;
      case "tasteprint":
        return <TasteprintStage {...common} />;
      case "task":
        return <TaskStage {...common} />;
      case "results":
        return <ResultsStage {...common} />;
    }
  })();

  return (
    <div className="app-root">
      <a className="skip-link" href="#main-content">Skip to case content</a>
      <AppHeader caseData={caseData} introActive={state.view === "intro"} onReplay={replayIntro} />
      {state.view === "intro" ? (
        <IntroExperience caseData={caseData} onExplore={exploreCase} />
      ) : (
        <>
          <MobileStageNav state={state} dispatch={dispatch} />
          <div className="workspace-shell">
            <SourceRail caseData={caseData} state={state} dispatch={dispatch} onReset={reset} />
            <main className="primary-workspace" id="main-content">{stage}</main>
            <InspectorShell
              open={!compactLayout || inspectorOpen}
              modal={compactLayout}
              title={inspectorTitle}
              onClose={() => setInspectorOpen(false)}
            >
              <SelectionInspector caseData={caseData} state={state} dispatch={dispatch} onNavigate={() => setInspectorOpen(false)} />
            </InspectorShell>
          </div>
        </>
      )}
      <div className="sr-only" aria-live="polite">
        {state.resultMode === "sandbox" ? "Sandbox ranking updated from local controls." : ""}
      </div>
    </div>
  );
}
