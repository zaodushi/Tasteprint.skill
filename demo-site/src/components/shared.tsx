import type { ReactNode } from "react";
import {
  Archive,
  ArrowRight,
  AtSign,
  BadgeCheck,
  CircleHelp,
  ClipboardList,
  ExternalLink,
  FlaskConical,
  Info,
  ShoppingCart,
  TriangleAlert,
  Video,
  Wrench,
} from "lucide-react";
import type {
  ArtifactStatus,
  Candidate,
  EvidenceRelation,
  SourceId,
} from "../types";
import { publicResourceHref } from "../resource";

const statusLabels: Record<ArtifactStatus, string> = {
  captured: "Captured",
  "archived-output": "Recorded output",
  derived: "Derived",
  "reconstructed-for-demo": "Reconstructed",
};

const statusIcons: Record<ArtifactStatus, typeof Archive> = {
  captured: BadgeCheck,
  "archived-output": Archive,
  derived: Wrench,
  "reconstructed-for-demo": FlaskConical,
};

const productImageByCandidateId: Record<string, string> = {
  "candidate-uplift": "products/uplift-v2-commercial-c-frame.jpg",
  "candidate-vivo": "products/vivo-desk-v103e.jpg",
  "candidate-huanuo": "products/huanuo-b0cqj4w6n2.jpg",
  "candidate-ergear": "products/ergear-b0cqnv8wbs.jpg",
  "candidate-topsky": "products/topsky-b0gfnfhz1h.jpg",
};

export function StatusBadge({ status, compact = false }: { status: ArtifactStatus; compact?: boolean }) {
  const Icon = statusIcons[status];
  return (
    <span className={`status-badge status-${status}${compact ? " status-compact" : ""}`}>
      <Icon size={13} aria-hidden="true" />
      {statusLabels[status]}
    </span>
  );
}

const sourceLabels: Record<SourceId, string> = {
  amazon: "Amazon",
  youtube: "YouTube",
  x: "X",
  questionnaire: "Questionnaire",
};

export function SourceIcon({ source, size = 16 }: { source: SourceId; size?: number }) {
  const props = { size, "aria-hidden": true as const };
  switch (source) {
    case "amazon":
      return <ShoppingCart {...props} />;
    case "youtube":
      return <Video {...props} />;
    case "x":
      return <AtSign {...props} />;
    case "questionnaire":
      return <ClipboardList {...props} />;
  }
}

export function SourceBadge({ source }: { source: SourceId }) {
  return (
    <span className={`source-badge source-${source}`}>
      <SourceIcon source={source} size={14} />
      {sourceLabels[source]}
    </span>
  );
}

export function RelationBadge({ relation }: { relation: EvidenceRelation }) {
  return <span className={`relation-badge relation-${relation}`}>{relation}</span>;
}

export function ExternalAnchor({
  href,
  children,
  className = "",
  label,
}: {
  href: string;
  children: ReactNode;
  className?: string;
  label?: string;
}) {
  const resolvedHref = publicResourceHref(href);
  return (
    <a
      className={className}
      href={resolvedHref}
      target="_blank"
      rel="noopener noreferrer"
      referrerPolicy="no-referrer"
      aria-label={label}
    >
      {children}
      <ExternalLink size={15} aria-hidden="true" />
    </a>
  );
}

export function InfoCallout({
  tone = "info",
  title,
  children,
}: {
  tone?: "info" | "warning" | "neutral";
  title: string;
  children: ReactNode;
}) {
  const Icon = tone === "warning" ? TriangleAlert : tone === "neutral" ? CircleHelp : Info;
  return (
    <aside className={`callout callout-${tone}`}>
      <Icon size={18} aria-hidden="true" />
      <div>
        <strong>{title}</strong>
        <div>{children}</div>
      </div>
    </aside>
  );
}

export function EmptyState({
  title,
  detail,
  action,
}: {
  title: string;
  detail: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <CircleHelp size={24} aria-hidden="true" />
      <h3>{title}</h3>
      <p>{detail}</p>
      {action}
    </div>
  );
}

export function ProductVisual({ candidate, compact = false }: { candidate: Candidate; compact?: boolean }) {
  const imagePath = productImageByCandidateId[candidate.id];
  if (!imagePath) {
    return (
      <div className={`product-visual${compact ? " product-visual-compact" : ""}`} aria-label={`${candidate.name} image unavailable`}>
        <span className="product-brand">{candidate.brand}</span>
        <span className="product-kind">Standing desk frame</span>
      </div>
    );
  }
  return (
    <div className={`product-visual product-visual-image${compact ? " product-visual-compact" : ""}`}>
      <img
        src={publicResourceHref(imagePath)}
        alt={`${candidate.name} standing desk frame`}
        loading="lazy"
        decoding="async"
      />
    </div>
  );
}

export interface TraceNode {
  id: string;
  label: string;
  meta: string;
  status?: ArtifactStatus;
  active?: boolean;
}

export function TraceFlow({ nodes, label = "Evidence trace" }: { nodes: TraceNode[]; label?: string }) {
  return (
    <div className="trace-flow" role="group" aria-label={label} tabIndex={0}>
      {nodes.map((node, index) => (
        <div className="trace-step-wrap" key={node.id}>
          <div className={`trace-node${node.active ? " is-active" : ""}`}>
            <span className="trace-node-index">{String(index + 1).padStart(2, "0")}</span>
            <strong>{node.label}</strong>
            <span>{node.meta}</span>
            {node.status ? <StatusBadge status={node.status} compact /> : null}
          </div>
          {index < nodes.length - 1 ? (
            <span className="trace-arrow" aria-hidden="true">
              <ArrowRight size={18} />
            </span>
          ) : null}
        </div>
      ))}
    </div>
  );
}

export function Meter({ value, label }: { value: number; label: string }) {
  const percent = Math.round(Math.max(0, Math.min(1, value)) * 100);
  return (
    <div className="meter" aria-label={`${label}: ${percent} percent`}>
      <span className="meter-track">
        <span className="meter-fill" style={{ width: `${percent}%` }} />
      </span>
      <span className="meter-value">{percent}</span>
    </div>
  );
}
