"use client";
import React, { useRef, useState } from "react";
import { Icon } from "./icons";
import type { Rule } from "../types";

interface Proposal {
  title: string;
  category: string;
  description: string;
  trigger: string;
  action: string;
  guardrail: string;
  backtest: { rate: number; matches: number; impact: number; window: number };
  approval: string;
  rule: Partial<Rule>;
}

const PROPOSALS: Array<Proposal & { match: RegExp }> = [
  {
    match: /mod(ifier)? ?25|car-?16|denial.*modifier/i,
    title: "UHC · Modifier 25 auto-fix",
    category: "Modifiers",
    description: "When UHC denies an E/M with CAR-16, append modifier 25 and resubmit if a separate procedure was performed.",
    trigger: "Claim denied · payer = UHC · reason = CAR-16",
    action: "Append modifier 25 to E/M line · resubmit",
    guardrail: "Only if visit includes separate procedure code",
    backtest: { rate: 92, matches: 284, impact: 41280, window: 90 },
    approval: "Requires Billing Manager sign-off each run (90d)",
    rule: {
      title: "UHC · Modifier 25 auto-fix",
      description: "When UHC denies an E/M with CAR-16, append modifier 25 and resubmit if a separate procedure was performed.",
      category: "Modifiers",
      conditions: [
        { id: "nc1", field: "Claim status", op: "is", value: "denied" },
        { id: "nc2", field: "Payer", op: "is", value: "UHC" },
        { id: "nc3", field: "Denial reason", op: "is", value: "CAR-16" },
        { id: "nc4", field: "Visit includes", op: "has", value: "separate procedure code" },
      ],
      actions: [
        { id: "na1", type: "add_modifier", label: "Append modifier", value: "25", note: "Significant, separately identifiable E/M" },
        { id: "na2", type: "branch", label: "Then", value: "Resubmit claim", note: "Auto-resubmit to UHC within 24h" },
      ],
    },
  },
  {
    match: /tobacco|99406|smok|cessation/i,
    title: "Preventive · Tobacco cessation capture",
    category: "Preventive",
    description: "Add CPT 99406 when 3+ minutes of tobacco cessation counseling is documented for a current smoker.",
    trigger: "Encounter note mentions tobacco counseling · duration ≥ 3 min · smoking status = current",
    action: "Add CPT 99406 · add ICD F17.210",
    guardrail: "Patient age ≥ 18 · not already coded on this claim",
    backtest: { rate: 96, matches: 147, impact: 2310, window: 90 },
    approval: "Auto-approve · provider review on first 10 firings",
    rule: {
      title: "Preventive · Tobacco cessation capture",
      description: "Add CPT 99406 when 3+ minutes of tobacco cessation counseling is documented for a current smoker.",
      category: "Preventive",
      conditions: [
        { id: "nc1", field: "Counseling topic", op: "mentions", value: "tobacco cessation" },
        { id: "nc2", field: "Counseling duration", op: "≥", value: "3 minutes" },
        { id: "nc3", field: "Smoking status", op: "is", value: "current smoker" },
        { id: "nc4", field: "Patient age", op: "≥", value: "18 years" },
      ],
      actions: [
        { id: "na1", type: "add_cpt", label: "Add CPT", value: "99406", note: "Tobacco cessation counseling, 3–10 min" },
        { id: "na2", type: "add_icd", label: "Add ICD-10", value: "F17.210", note: "Nicotine dependence, cigarettes" },
      ],
    },
  },
  {
    match: /awv|medicare.*wellness|annual wellness|g0439|g0438/i,
    title: "Medicare · AWV gap closure",
    category: "Preventive",
    description: "Flag Medicare patients due for an Annual Wellness Visit and auto-add G0438/G0439 when note meets AWV requirements.",
    trigger: "Patient on Medicare · no AWV in past 11 months · note covers HRA + prev services",
    action: "Add CPT G0438 (initial) or G0439 (subsequent) based on history",
    guardrail: "Only if visit type ≠ problem-focused AND HRA components documented",
    backtest: { rate: 89, matches: 62, impact: 11890, window: 90 },
    approval: "Requires provider review before billing",
    rule: {
      title: "Medicare · AWV gap closure",
      description: "Add G0438/G0439 for Medicare patients due for an AWV when HRA components are documented.",
      category: "Preventive",
      conditions: [
        { id: "nc1", field: "Primary insurance", op: "is", value: "Medicare" },
        { id: "nc2", field: "Last AWV", op: ">", value: "11 months ago" },
        { id: "nc3", field: "Note includes HRA", op: "is", value: "true" },
        { id: "nc4", field: "Visit type", op: "is not", value: "problem-focused" },
      ],
      actions: [
        { id: "na1", type: "branch", label: "If first AWV", value: "G0438", note: "Initial AWV" },
        { id: "na2", type: "branch", label: "Else", value: "G0439", note: "Subsequent AWV" },
      ],
    },
  },
  {
    match: /.*/,
    title: "Custom automation",
    category: "Quality",
    description: "Flags matching encounters for review before claim submission.",
    trigger: "Encounter matches your criteria",
    action: "Flag for billing team review",
    guardrail: "Only during active rule window",
    backtest: { rate: 74, matches: 38, impact: 520, window: 90 },
    approval: "Requires Billing Manager sign-off each run",
    rule: {
      title: "Custom automation",
      description: "Drafted from your description. Edit the details to refine.",
      category: "Quality",
      conditions: [{ id: "nc1", field: "Encounter matches", op: "is", value: "your description" }],
      actions: [{ id: "na1", type: "add_cpt", label: "Flag for review", value: "—", note: "Review by billing team" }],
    },
  },
];

const SAMPLE_PROMPTS = [
  "When UHC denies an E/M with CAR-16, append modifier 25 and resubmit.",
  "Flag 99406 whenever I document tobacco cessation counseling for 3+ min.",
  "Add a Medicare AWV gap-closure rule for patients due in the next 30 days.",
];

function pickProposal(text: string): Proposal {
  for (const p of PROPOSALS) {
    if (p.match.test(text)) return p;
  }
  return PROPOSALS[PROPOSALS.length - 1];
}

const MATCH_CLAIMS = [
  { id: "C-48102", patient: "Reyes, D.", dos: "03-28", payer: "UHC PPO", outcome: "pay" as const, before: 112.40, after: 128.10 },
  { id: "C-48091", patient: "Hendricks, J.", dos: "03-26", payer: "UHC PPO", outcome: "pay" as const, before: 168.00, after: 183.70 },
  { id: "C-48077", patient: "Singh, R.", dos: "03-25", payer: "UHC HMO", outcome: "pay" as const, before: 112.40, after: 143.80 },
  { id: "C-48041", patient: "Bergen, K.", dos: "03-22", payer: "UHC PPO", outcome: "pay" as const, before: 112.40, after: 128.10 },
  { id: "C-47998", patient: "Nakamura, H.", dos: "03-18", payer: "UHC PPO", outcome: "pay" as const, before: 168.00, after: 214.40 },
  { id: "C-47982", patient: "Choi, E.", dos: "03-16", payer: "UHC PPO", outcome: "pending" as const, before: 112.40, after: 128.10 },
];

interface ProposedCardProps {
  proposal: Proposal;
  onApprove: () => void;
  onEdit: () => void;
  onShowMatches: () => void;
}

const ProposedCard: React.FC<ProposedCardProps> = ({ proposal, onApprove, onEdit, onShowMatches }) => {
  const bt = proposal.backtest;
  const firedColor = bt.rate >= 90 ? "green" : bt.rate >= 75 ? "amber" : "red";
  return (
    <div className="bre-pa-card">
      <div className="bre-pa-kicker">Proposed automation</div>
      <h3 className="bre-pa-title">{proposal.title}</h3>
      <div className="bre-pa-sub">{proposal.description}</div>
      <div className="bre-pa-rows">
        {[
          { label: "Trigger", value: proposal.trigger },
          { label: "Action", value: proposal.action },
          { label: "Guardrail", value: proposal.guardrail },
          { label: "Approval", value: proposal.approval },
        ].map((row) => (
          <div key={row.label} className="bre-pa-row">
            <div className="bre-pa-label">{row.label}</div>
            <div className="bre-pa-value">{row.value}</div>
          </div>
        ))}
        <div className="bre-pa-row">
          <div className="bre-pa-label">Backtest</div>
          <div className="bre-pa-value">
            <div className="bre-pa-bt">
              <span className={`bre-pa-bt-stat ${firedColor}`}>
                <b>{bt.rate}%</b> pay rate on <b>{bt.matches}</b> historical matches
              </span>
              <span className="bre-pa-bt-sep">·</span>
              <span className="bre-pa-bt-impact">+${bt.impact.toLocaleString()} projected over {bt.window}d</span>
            </div>
          </div>
        </div>
      </div>
      <div className="bre-pa-actions">
        <button className="bre-btn bre-btn-primary" onClick={onApprove}>
          <Icon name="check" size={14} color="#fff" /> Approve &amp; ship
        </button>
        <button className="bre-btn bre-btn-ghost" onClick={onEdit}>Edit</button>
        <button className="bre-pa-link" onClick={onShowMatches}>View sample matches</button>
      </div>
    </div>
  );
};

const MatchList: React.FC = () => (
  <div className="bre-match-card">
    <div className="bre-match-head">
      <h4>Sample matched claims</h4>
      <span className="bre-match-sub">Random sample of 6 from 284 · click any to open the original claim</span>
    </div>
    <div className="bre-match-table">
      <div className="bre-match-row head-row">
        <div>Claim</div><div>DoS</div><div>Payer</div><div>Outcome</div><div className="ta-r">Was</div><div className="ta-r">Now</div>
      </div>
      {MATCH_CLAIMS.map((c) => (
        <div key={c.id} className="bre-match-row">
          <div>
            <div className="bre-c-cid">{c.id}</div>
            <div className="bre-c-pt">{c.patient}</div>
          </div>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 11.5, color: "var(--fg-secondary)" }}>{c.dos}</div>
          <div>{c.payer}</div>
          <div><span className={`bre-outcome ${c.outcome}`}>{c.outcome === "pay" ? "Paid" : "Pending"}</span></div>
          <div className="bre-amt-was">${c.before.toFixed(2)}</div>
          <div className="bre-amt-now">${c.after.toFixed(2)}</div>
        </div>
      ))}
    </div>
  </div>
);

interface ComposerProps {
  onCancel: () => void;
  onShip: (rule: Partial<Rule>, keepEditing?: boolean) => void;
}

export const Composer: React.FC<ComposerProps> = ({ onCancel, onShip }) => {
  const [draft, setDraft] = useState("");
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [busy, setBusy] = useState(false);
  const [showMatches, setShowMatches] = useState(false);
  const inputRef = useRef<HTMLDivElement>(null);

  const submit = (text: string) => {
    const t = text.trim();
    if (!t || busy) return;
    setBusy(true);
    setProposal(null);
    setShowMatches(false);
    setTimeout(() => {
      setProposal(pickProposal(t));
      setBusy(false);
    }, 900);
  };

  const reset = () => {
    setProposal(null);
    setDraft("");
    setShowMatches(false);
    if (inputRef.current) { inputRef.current.innerText = ""; inputRef.current.focus(); }
  };

  return (
    <section className="bre-composer">
      <div className="bre-composer-head">
        <button className="bre-composer-back" onClick={onCancel}>
          <Icon name="chevron_right" size={14} style={{ transform: "rotate(180deg)" }} /> All rules
        </button>
        <span className="kicker">New rule</span>
        <h2>What should this automation do?</h2>
        <p>Describe it in plain English. Athelas AI drafts a structured automation you can review, backtest, and ship.</p>
      </div>

      <div className="bre-composer-inputwrap">
        <div className="bre-composer-input">
          <div
            className="bre-ci-box"
            contentEditable
            suppressContentEditableWarning
            ref={inputRef}
            data-placeholder="e.g. When UHC denies an E/M with CAR-16, append modifier 25 and resubmit…"
            onInput={(e) => setDraft(e.currentTarget.innerText)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submit(e.currentTarget.innerText);
              }
            }}
          />
          <button
            className="bre-ci-send"
            disabled={!draft.trim() || busy}
            onClick={() => submit(draft)}
          >
            <Icon name="sparkle" size={14} color="#fff" /> Draft automation
          </button>
        </div>

        {!proposal && !busy && (
          <div className="bre-composer-suggest">
            <div className="bre-qr-label">Try one of these</div>
            {SAMPLE_PROMPTS.map((p, i) => (
              <button key={i} className="bre-qr" onClick={() => {
                if (inputRef.current) inputRef.current.innerText = p;
                setDraft(p);
                submit(p);
              }}>
                <Icon name="sparkle" size={14} /><span>{p}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {busy && (
        <div className="bre-composer-busy">
          <div className="bre-busy-spin" />
          <div>
            <div className="bre-busy-title">Drafting your automation…</div>
            <div className="bre-busy-sub">Replaying the last 90 days of claims to estimate impact</div>
          </div>
        </div>
      )}

      {proposal && !busy && (
        <div className="bre-composer-result">
          <ProposedCard
            proposal={proposal}
            onApprove={() => onShip(proposal.rule)}
            onEdit={() => onShip(proposal.rule, true)}
            onShowMatches={() => setShowMatches((s) => !s)}
          />
          {showMatches && <MatchList />}
          <div style={{ display: "flex", gap: 12 }}>
            <button className="bre-pa-link" style={{ marginLeft: 0 }} onClick={reset}>Try a different prompt</button>
          </div>
        </div>
      )}
    </section>
  );
};
