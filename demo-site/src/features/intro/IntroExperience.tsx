import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  Braces,
  Check,
  ChevronDown,
  ChevronUp,
  CircleCheck,
  ExternalLink,
  FileText,
  Fingerprint,
  Globe2,
  LoaderCircle,
  LockKeyhole,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Search,
  UserRound,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { ProductVisual } from "../../components/shared";
import type { PublicCase } from "../../types";

const sceneDuration = 3000;

const replaySteps = [
  { label: "Request", duration: sceneDuration },
  { label: "Interpret request", duration: sceneDuration },
  { label: "Read skill", duration: sceneDuration },
  { label: "Locate profile", duration: sceneDuration },
  { label: "Read profile", duration: sceneDuration },
  { label: "Extract preferences", duration: sceneDuration },
  { label: "Build hypotheses", duration: sceneDuration },
  { label: "Plan task", duration: sceneDuration },
  { label: "Load Amazon guide", duration: sceneDuration },
  { label: "Open Amazon", duration: sceneDuration },
  { label: "Search Amazon", duration: sceneDuration },
  { label: "Screen candidates", duration: sceneDuration },
  { label: "Inspect dimensions", duration: sceneDuration },
  { label: "Verify products", duration: sceneDuration },
  { label: "Compose answer", duration: sceneDuration },
  { label: "Recommendation", duration: 0 },
] as const;

const flowSteps = [
  { label: "Request + profile", detail: "Goal, constraints, relevant priors", scene: 0 },
  { label: "Task hypotheses", detail: "Filter, rank, ask if needed", scene: 6 },
  { label: "Live research", detail: "Search and verify candidates", scene: 9 },
  { label: "Recommendation", detail: "Five options, risks, trade-offs", scene: 14 },
] as const;

const finalScene = replaySteps.length - 1;

function useReducedMotion() {
  const query = "(prefers-reduced-motion: reduce)";
  const [reduced, setReduced] = useState(() => window.matchMedia(query).matches);

  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setReduced(media.matches);
    media.addEventListener("change", update);
    update();
    return () => media.removeEventListener("change", update);
  }, []);

  return reduced;
}

function ToolCall({
  icon: Icon,
  path,
  detail,
  active,
  chips = [],
}: {
  icon: LucideIcon;
  path: string;
  detail: string;
  active: boolean;
  chips?: string[];
}) {
  return (
    <div className={`session-tool-call${active ? " is-active" : " is-complete"}`}>
      <span className="tool-call-icon"><Icon size={16} aria-hidden="true" /></span>
      <span className="tool-call-copy">
        <span className="tool-call-path"><small>from</small><code>{path}</code></span>
        <span className="tool-call-detail">{detail}</span>
        {chips.length > 0 ? <span className="tool-call-chips">{chips.map((chip) => <span key={chip}>{chip}</span>)}</span> : null}
      </span>
      <span className="tool-call-state" aria-label={active ? "In progress" : "Complete"}>
        {active ? <LoaderCircle size={16} aria-hidden="true" /> : <CircleCheck size={16} aria-hidden="true" />}
      </span>
    </div>
  );
}

function ThinkingIndicator({ label, detail }: { label: string; detail: string }) {
  return (
    <div className="processing-indicator" role="status">
      <span className="processing-dots" aria-hidden="true"><span /><span /><span /></span>
      <span><strong>{label}</strong><small>{detail}</small></span>
    </div>
  );
}

function SessionTranscript({
  caseData,
  scene,
  promptExpanded,
  onPromptDisclosure,
  reducedMotion,
}: {
  caseData: PublicCase;
  scene: number;
  promptExpanded: boolean;
  onPromptDisclosure: () => void;
  reducedMotion: boolean;
}) {
  const transcriptRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const transcript = transcriptRef.current;
    if (!transcript) return;
    if (typeof transcript.scrollTo === "function") {
      transcript.scrollTo({ top: transcript.scrollHeight, behavior: reducedMotion ? "auto" : "smooth" });
    } else {
      transcript.scrollTop = transcript.scrollHeight;
    }
  }, [reducedMotion, scene]);

  return (
    <div className="session-transcript" ref={transcriptRef}>
      <article className="session-turn user-turn">
        <div className="turn-body">
          <span className="turn-label">You</span>
          <p className={promptExpanded ? "is-expanded" : ""}>{caseData.task.exactPrompt}</p>
          <button type="button" className="turn-disclosure" aria-expanded={promptExpanded} onClick={onPromptDisclosure}>
            {promptExpanded ? "Show less" : "View full request"}
            {promptExpanded ? <ChevronUp size={14} aria-hidden="true" /> : <ChevronDown size={14} aria-hidden="true" />}
          </button>
        </div>
        <span className="turn-avatar user-avatar"><UserRound size={16} aria-hidden="true" /></span>
      </article>

      {scene === 0 ? <span className="request-delivered"><Check size={13} aria-hidden="true" /> Request sent</span> : null}

      {scene >= 1 ? (
        <article className="session-turn agent-turn">
          <span className="turn-avatar agent-avatar"><Bot size={17} aria-hidden="true" /></span>
          <div className="turn-body agent-turn-body">
            <span className="turn-label">Tasteprint agent</span>

            {scene === 1 ? (
              <ThinkingIndicator
                label="Understanding your request"
                detail="Separating hard constraints from preferences before reading any profile signal"
              />
            ) : (
              <p>I’ll treat your current request as authoritative, inspect the recorded Tasteprint for relevant priors, and verify compatible frames on Amazon.</p>
            )}

            <div className="session-tool-stack">
              {scene >= 2 ? (
                <ToolCall
                  icon={FileText}
                  path="tasteprint/SKILL.md"
                  detail="Recommendation workflow, precedence rules, and output requirements"
                  active={scene === 2}
                />
              ) : null}
              {scene === 3 ? (
                <ThinkingIndicator
                  label="Locating the Tasteprint profile"
                  detail="Resolving the profile path and checking which evidence is relevant to this task"
                />
              ) : null}
              {scene >= 4 ? (
                <ToolCall
                  icon={Fingerprint}
                  path="tasteprint/user-profile.md"
                  detail={`${caseData.priors.length} cautious priors grounded in ${caseData.evidence.length} approved evidence excerpts`}
                  chips={["Technical workspace", "Quality first", "Comparison-oriented"]}
                  active={scene === 4}
                />
              ) : null}
              {scene >= 5 ? (
                <div className="profile-synthesis">
                  <span>Relevant profile signals</span>
                  <strong>Favor stable, well-supported equipment and comparison-ready evidence.</strong>
                  <small>Used only as secondary ranking evidence after the explicit tabletop, height, and marketplace constraints.</small>
                </div>
              ) : null}
              {scene === 6 ? (
                <ThinkingIndicator
                  label="Building task hypotheses"
                  detail="Translating the request and relevant priors into filters and verification checks"
                />
              ) : null}
              {scene >= 7 ? (
                <ToolCall
                  icon={Braces}
                  path="references/task-hypotheses.md"
                  detail="Tabletop fit, standing height, stability, and Amazon-only sourcing remain hard constraints"
                  chips={["180 × 80 × 3 cm", "185 cm user", "Dual motor", "Stable frame"]}
                  active={scene === 7}
                />
              ) : null}
              {scene >= 8 ? (
                <ToolCall
                  icon={Globe2}
                  path="references/platforms/amazon.md"
                  detail="Load marketplace research rules and browser verification procedure"
                  active={scene === 8}
                />
              ) : null}
            </div>

            {scene >= 8 ? <p className="agent-plan-note"><Check size={15} aria-hidden="true" /> Task plan ready. I’ll screen candidate frames, then open listings to verify dimensions and height range.</p> : null}
            {scene === 14 ? (
              <>
                <p className="research-return-note"><CircleCheck size={15} aria-hidden="true" /> Amazon research complete: five compatible frames retained and key listing facts checked.</p>
                <ThinkingIndicator
                  label="Composing the recommendation"
                  detail="Comparing fit, standing height, stability evidence, price tier, and retained caveats"
                />
              </>
            ) : null}
          </div>
        </article>
      ) : null}
    </div>
  );
}

function BrowserResearch({
  caseData,
  scene,
  inspectedCandidateId,
  onInspect,
}: {
  caseData: PublicCase;
  scene: number;
  inspectedCandidateId: string | null;
  onInspect: (id: string) => void;
}) {
  const opening = scene === 9;
  const searching = scene === 10;
  const screening = scene === 11;
  const readingListing = scene === 12;
  const verified = scene >= 13;
  const fallback = verified ? caseData.candidates.at(-1) : caseData.candidates[0];
  const candidate = caseData.candidates.find(({ id }) => id === inspectedCandidateId) ?? fallback;
  const visibleCandidates = searching ? caseData.candidates.slice(0, 2) : caseData.candidates;
  if (!candidate) return null;

  const verificationCopy = (() => {
    if (verified) return { title: "Key facts verified", detail: "Dimensions, height, and stability signals checked" };
    if (readingListing) return { title: "Reading listing facts", detail: "Opening product details and retained specifications" };
    if (screening) return { title: "Shortlist assembled", detail: "Five plausible frames retained for listing-level checks" };
    return { title: "Scanning search results", detail: "Comparing dimensions, motor type, capacity, and brand signals" };
  })();

  return (
    <div className="research-browser">
      <div className="browser-chrome">
        <div className="browser-controls" aria-hidden="true"><ArrowLeft size={15} /><ArrowRight size={15} /><RotateCw size={14} /></div>
        <div className="browser-address"><LockKeyhole size={13} aria-hidden="true" /><span>{opening ? "amazon.com" : "amazon.com/s?k=dual+motor+standing+desk+frame+180cm"}</span></div>
        <span className="browser-domain">Amazon research</span>
      </div>
      <div className="market-search-bar">
        <strong>amazon</strong>
        <span>{opening ? "Search Amazon" : "dual motor standing desk frame for 180 × 80 cm top"}</span>
        <span className="market-search-icon"><Search size={16} aria-hidden="true" /></span>
      </div>

      {opening ? (
        <div className="research-opening">
          <span className="research-opening-icon"><Globe2 size={24} aria-hidden="true" /></span>
          <ThinkingIndicator
            label="Opening Amazon"
            detail="Starting a marketplace-only research session with the task constraints attached"
          />
          <div className="research-opening-lines" aria-hidden="true"><span /><span /><span /></div>
        </div>
      ) : <div className="research-workspace">
        <section className="research-results" aria-labelledby="research-results-heading">
          <div className="research-section-heading">
            <div><span className="eyebrow">Live research replay</span><h2 id="research-results-heading">Candidate screening</h2></div>
            <span>{searching ? "Searching…" : `${caseData.candidates.length} retained`}</span>
          </div>
          <div className="research-result-list">
            {visibleCandidates.map((item) => {
              const selected = item.id === candidate.id;
              const status = verified ? selected ? "Verified" : "Checked" : readingListing ? selected ? "Inspecting" : "Retained" : screening ? "Retained" : selected ? "Scanning" : "Found";
              return (
                <button type="button" className={`research-result${selected ? " is-selected" : ""}`} key={item.id} onClick={() => onInspect(item.id)}>
                  <span className="research-rank">{item.rank}</span>
                  <ProductVisual candidate={item} compact />
                  <span className="research-result-copy"><strong>{item.name}</strong><small>{item.features.slice(0, 3).join(" · ")}</small></span>
                  <span className="research-status">{status}</span>
                </button>
              );
            })}
            {searching ? Array.from({ length: 3 }, (_, index) => (
              <div className="research-result-skeleton" aria-hidden="true" key={index}><span /><span><i /><i /></span></div>
            )) : null}
          </div>
        </section>

        <aside className="listing-inspection" aria-label={`Listing verification for ${candidate.name}`}>
          <div className="listing-inspection-top">
            <ProductVisual candidate={candidate} />
            <div><span>{candidate.brand}</span><h2>{candidate.name}</h2><small>Amazon listing snapshot</small></div>
          </div>
          <div className={`verification-state${verified || screening ? " is-deep" : ""}`}>
            {verified || screening ? <CircleCheck size={16} aria-hidden="true" /> : <LoaderCircle size={16} aria-hidden="true" />}
            <span><strong>{verificationCopy.title}</strong><small>{verificationCopy.detail}</small></span>
          </div>
          {readingListing || verified ? (
            <>
              <dl className="listing-facts">
                {candidate.facts.slice(0, 4).map((fact) => <div key={fact.label}><dt>{fact.label}</dt><dd>{fact.value}</dd></div>)}
              </dl>
              {verified ? <p className="listing-caveat"><strong>Retained caveat</strong>{candidate.concerns[0] ?? "No additional limitation was retained."}</p> : null}
              <a href={candidate.amazonUrl} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">
                Open Amazon listing <ExternalLink size={14} aria-hidden="true" />
              </a>
            </>
          ) : (
            <ThinkingIndicator
              label={searching ? "Collecting plausible candidates" : "Preparing listing checks"}
              detail={searching ? "More results will appear as the search is screened" : "Next: open retained products and verify exact specifications"}
            />
          )}
        </aside>
      </div>}
    </div>
  );
}

function RecommendationAnswer({ caseData, onExplore }: { caseData: PublicCase; onExplore: () => void }) {
  return (
    <div className="final-session-answer">
      <article className="session-turn agent-turn final-agent-turn">
        <span className="turn-avatar agent-avatar"><Bot size={17} aria-hidden="true" /></span>
        <div className="turn-body agent-turn-body">
          <span className="turn-label">Tasteprint agent</span>
          <p>Your 180 × 80 cm tabletop and standing-height requirement narrow the field to these five Amazon frames. I prioritized stability and dimensional fit, then used the workspace profile only for secondary trade-offs.</p>
          <div className="answer-table" role="table" aria-label="Recorded five-product recommendation">
            <div className="answer-row answer-head" role="row"><span role="columnheader">Rank</span><span role="columnheader">Recommendation</span><span role="columnheader">Fit summary</span><span aria-hidden="true" /></div>
            {caseData.candidates.map((candidate) => (
              <div className="answer-row" role="row" key={candidate.id}>
                <span className="answer-rank" role="cell">{candidate.rank}</span>
                <span className="answer-product" role="cell"><strong>{candidate.name}</strong><small>{candidate.features.slice(0, 2).join(" · ")}</small></span>
                <span className="answer-fit" role="cell">{candidate.archivedExplanation}</span>
                <a href={candidate.amazonUrl} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer" aria-label={`Open ${candidate.name} on Amazon`}><ExternalLink size={15} aria-hidden="true" /></a>
              </div>
            ))}
          </div>
          <div className="answer-actions">
            <button type="button" className="session-primary-action" onClick={onExplore}>Explore why these fit <ArrowRight size={16} aria-hidden="true" /></button>
          </div>
        </div>
      </article>
    </div>
  );
}

function flowIndexForScene(scene: number) {
  if (scene >= 14) return 3;
  if (scene >= 9) return 2;
  if (scene >= 6) return 1;
  return 0;
}

export function IntroExperience({
  caseData,
  onExplore,
}: {
  caseData: PublicCase;
  onExplore: () => void;
}) {
  const reducedMotion = useReducedMotion();
  const [scene, setScene] = useState(() => reducedMotion ? finalScene : 0);
  const [playing, setPlaying] = useState(() => !reducedMotion);
  const [promptExpanded, setPromptExpanded] = useState(false);
  const [inspectedCandidateId, setInspectedCandidateId] = useState<string | null>(null);
  const visibleScene = reducedMotion ? finalScene : scene;
  const isPlaying = playing && visibleScene < finalScene && !reducedMotion;
  const browserActive = visibleScene >= 9 && visibleScene <= 13;
  const activeFlowIndex = flowIndexForScene(visibleScene);
  const currentLabel = useMemo(() => replaySteps[visibleScene]?.label ?? "Request", [visibleScene]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setTimeout(
      () => setScene((current) => Math.min(finalScene, current + 1)),
      replaySteps[visibleScene]?.duration ?? 0,
    );
    return () => window.clearTimeout(timer);
  }, [isPlaying, visibleScene]);

  const selectScene = (nextScene: number) => {
    setScene(nextScene);
    setPlaying(false);
  };

  const restart = () => {
    setInspectedCandidateId(null);
    setPromptExpanded(false);
    if (reducedMotion) {
      setScene(finalScene);
      setPlaying(false);
      return;
    }
    setScene(0);
    setPlaying(true);
  };

  const togglePlayback = () => {
    if (visibleScene === finalScene) {
      restart();
      return;
    }
    setPlaying((current) => !current);
  };

  return (
    <main className="intro-view" id="main-content" aria-labelledby="intro-heading">
      <section className="session-replay" aria-label="Recorded Tasteprint agent session">
        <aside className="session-sidebar">
          <div className="session-skill-brand"><span><Fingerprint size={16} aria-hidden="true" /></span><div><strong>Tasteprint</strong><small>Agent skill</small></div></div>
          <button type="button" className="session-current" onClick={restart}>
            <span className="session-live-dot" aria-hidden="true" />
            <span><strong>Standing desk recommendation</strong><small>Recorded case replay</small></span>
          </button>
          <nav className="session-flow" aria-label="Recommendation workflow">
            <span className="session-nav-label">Case flow</span>
            {flowSteps.map((step, index) => (
              <button type="button" key={step.label} className={activeFlowIndex === index ? "is-active" : activeFlowIndex > index ? "is-complete" : ""} onClick={() => selectScene(step.scene)}>
                <span>{activeFlowIndex > index ? <Check size={13} aria-hidden="true" /> : index + 1}</span>
                <span><strong>{step.label}</strong><small>{step.detail}</small></span>
              </button>
            ))}
          </nav>
          <div className="session-profile-summary"><Fingerprint size={15} aria-hidden="true" /><span><strong>{caseData.priors.length} profile priors</strong><small>{caseData.evidence.length} evidence excerpts</small></span></div>
        </aside>

        <div className="session-main">
          <header className="session-header">
            <div className="session-heading"><h1 id="intro-heading" tabIndex={-1}>Standing desk recommendation</h1><small>{currentLabel}</small></div>
            <div className="workspace-tabs" aria-label="Replay workspace">
              <button type="button" className={!browserActive ? "is-active" : ""} aria-pressed={!browserActive} onClick={() => selectScene(visibleScene >= 14 ? visibleScene : 8)}><Bot size={15} aria-hidden="true" /> Agent session</button>
              <button type="button" className={browserActive ? "is-active" : ""} aria-pressed={browserActive} onClick={() => selectScene(9)}><Globe2 size={15} aria-hidden="true" /> Amazon research</button>
            </div>
            <div className="session-playback">
              <button type="button" className="icon-button" onClick={togglePlayback} title={isPlaying ? "Pause replay" : visibleScene === finalScene ? "Replay from start" : "Resume replay"}>
                {isPlaying ? <Pause size={17} aria-hidden="true" /> : visibleScene === finalScene ? <RotateCcw size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}
                <span className="sr-only">{isPlaying ? "Pause replay" : visibleScene === finalScene ? "Replay from start" : "Resume replay"}</span>
              </button>
              <div className="session-scene-selector" aria-label="Replay scenes">
                {replaySteps.map((step, index) => (
                  <button type="button" key={step.label} className={visibleScene === index ? "is-active" : visibleScene > index ? "is-complete" : ""} aria-label={`Show ${step.label} scene`} aria-current={visibleScene === index ? "step" : undefined} title={step.label} onClick={() => selectScene(index)}><span /></button>
                ))}
              </div>
            </div>
          </header>
          <div className="session-progress" aria-hidden="true"><span style={{ width: `${(visibleScene / finalScene) * 100}%` }} /></div>

          <div className="session-stage" aria-live="polite">
            {browserActive ? (
              <BrowserResearch caseData={caseData} scene={visibleScene} inspectedCandidateId={inspectedCandidateId} onInspect={setInspectedCandidateId} />
            ) : visibleScene === finalScene ? (
              <RecommendationAnswer caseData={caseData} onExplore={onExplore} />
            ) : (
              <SessionTranscript caseData={caseData} scene={visibleScene} promptExpanded={promptExpanded} onPromptDisclosure={() => setPromptExpanded((current) => !current)} reducedMotion={reducedMotion} />
            )}
          </div>
        </div>
      </section>

      <p className="sr-only" aria-live="polite">Replay scene: {currentLabel}.</p>
    </main>
  );
}
