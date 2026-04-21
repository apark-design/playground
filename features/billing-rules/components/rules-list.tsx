"use client";
import React, { useMemo, useState } from "react";
import { Icon } from "./icons";
import type { Rule } from "../types";

const CAT_COLORS: Record<string, { bg: string; fg: string }> = {
  Preventive: { bg: "#EDF7EE", fg: "#367E3A" },
  "E/M": { bg: "#EEF3FF", fg: "#1566B7" },
  Screening: { bg: "#F0ECF8", fg: "#593696" },
  "Care management": { bg: "#FFF5E5", fg: "#7A3F05" },
  Modifiers: { bg: "#FDE8E8", fg: "#8D0C0C" },
  Quality: { bg: "#E2E4E8", fg: "#343B49" },
};

function summarizeCodes(rule: Rule) {
  const codes: { kind: string; v: string }[] = [];
  rule.actions.forEach((a) => {
    if (a.type === "add_cpt" || a.type === "branch") codes.push({ kind: "cpt", v: a.value });
    else if (a.type === "add_icd") codes.push({ kind: "icd", v: a.value });
    else if (a.type === "add_modifier") codes.push({ kind: "mod", v: "mod " + a.value });
  });
  return codes;
}

interface RuleRowProps {
  rule: Rule;
  active: boolean;
  onClick: () => void;
  onToggle: (id: string) => void;
}

const RuleRow: React.FC<RuleRowProps> = ({ rule, active, onClick, onToggle }) => {
  const codes = summarizeCodes(rule);
  const cat = CAT_COLORS[rule.category] ?? CAT_COLORS["Quality"];
  return (
    <div className={`bre-rule-row${active ? " active" : ""}`} onClick={onClick}>
      <div className="bre-rr-top">
        <div className="bre-rr-title">{rule.title}</div>
        <div
          className="bre-rr-toggle"
          onClick={(e) => { e.stopPropagation(); onToggle(rule.id); }}
        >
          <div className={`bre-switch sm${rule.enabled ? " on" : ""}`} />
        </div>
      </div>
      <div className="bre-rr-summary">{rule.description}</div>
      <div className="bre-rr-codes">
        <span className="bre-code-chip" style={{ background: cat.bg, color: cat.fg }}>{rule.category}</span>
        {codes.slice(0, 3).map((c, i) => (
          <span key={i} className={`bre-code-chip ${c.kind}`}>{c.v}</span>
        ))}
      </div>
      <div className="bre-rr-meta">
        <span>Fired {rule.firedLast30}× in 30d</span>
        <span className="dot-sep">•</span>
        <span>Updated {rule.updatedAt}</span>
      </div>
    </div>
  );
};

interface RulesListProps {
  rules: Rule[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onToggle: (id: string) => void;
  onNew: () => void;
}

export const RulesList: React.FC<RulesListProps> = ({ rules, activeId, onSelect, onToggle, onNew }) => {
  const [tab, setTab] = useState<"all" | "on" | "off">("all");
  const [q, setQ] = useState("");

  const filtered = useMemo(() => {
    let out = rules;
    if (tab === "on") out = out.filter((r) => r.enabled);
    if (tab === "off") out = out.filter((r) => !r.enabled);
    if (q) out = out.filter((r) => (r.title + " " + r.description).toLowerCase().includes(q.toLowerCase()));
    return out;
  }, [rules, tab, q]);

  return (
    <section className="bre-list-col">
      <div className="bre-list-header">
        <div className="bre-list-title">
          <h2>Billing rules</h2>
          <div className="bre-list-count">{rules.length} rules</div>
        </div>
        <div className="bre-list-search">
          <Icon name="search" size={16} />
          <input
            placeholder="Search rules, codes, categories"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <div className="bre-tab-row">
          {(["all", "on", "off"] as const).map((t) => (
            <div key={t} className={`bre-tab${tab === t ? " on" : ""}`} onClick={() => setTab(t)}>
              {t === "all" ? "All" : t === "on" ? "Enabled" : "Paused"}
            </div>
          ))}
        </div>
      </div>
      <button className="bre-new-rule-btn" onClick={onNew}>
        <Icon name="plus" size={16} color="#fff" /> New rule via chat
      </button>
      <div className="bre-list-scroll">
        {filtered.map((r) => (
          <RuleRow
            key={r.id}
            rule={r}
            active={r.id === activeId}
            onClick={() => onSelect(r.id)}
            onToggle={onToggle}
          />
        ))}
        {filtered.length === 0 && (
          <div style={{ padding: "32px 20px", textAlign: "center", color: "var(--fg-tertiary)", fontSize: 13 }}>
            No rules match.
          </div>
        )}
      </div>
    </section>
  );
};
