"use client";
import React, { useMemo, useState } from "react";
import { Icon } from "./icons";
import type { Rule } from "../types";

interface ClaimSignals {
  duration?: number;
  smoker?: boolean;
  procedure?: boolean;
  emLevel?: number;
  time?: number;
  screening?: boolean;
  ccmTime?: number;
  chronic?: number;
  sameDay?: boolean;
  quality?: boolean;
}

interface PoolClaim {
  id: string;
  patient: string;
  dos: string;
  provider: string;
  payer: string;
  note: string;
  signals: ClaimSignals;
  before: number;
  after: number;
  skipHint?: string;
}

interface EvaluatedClaim extends PoolClaim {
  result: { fire: boolean; reason?: string };
}

const CLAIM_POOL: Record<string, PoolClaim[]> = {
  Preventive: [
    { id: "C-48102", patient: "Reyes, D.", dos: "03-28", provider: "Dr. Torres", payer: "Aetna PPO", note: "AWV + cessation counseling, 6 min. Current smoker 1 pack/day.", signals: { duration: 6, smoker: true }, before: 112.40, after: 128.10 },
    { id: "C-48114", patient: "Okoro, N.", dos: "03-27", provider: "Dr. Torres", payer: "BCBS PPO", note: "Tobacco cessation, 4 min. Current smoker, failed Chantix previously.", signals: { duration: 4, smoker: true }, before: 168.00, after: 183.70 },
    { id: "C-48091", patient: "Hendricks, J.", dos: "03-26", provider: "Dr. Patel", payer: "Medicare", note: "Brief advice to quit, under 2 min. Pt not ready to quit.", signals: { duration: 1.5, smoker: true }, before: 176.20, after: 176.20, skipHint: "Duration <3 min" },
    { id: "C-48077", patient: "Singh, R.", dos: "03-25", provider: "Dr. Torres", payer: "United PPO", note: "COPD follow-up. Extensive cessation counseling, 11 min.", signals: { duration: 11, smoker: true }, before: 112.40, after: 143.80 },
    { id: "C-48065", patient: "Martell, P.", dos: "03-24", provider: "Dr. Patel", payer: "Aetna HMO", note: "HTN follow up. Offered cessation resources, no substantive counseling.", signals: { duration: 0, smoker: false }, before: 168.00, after: 168.00, skipHint: "No counseling documented" },
    { id: "C-48041", patient: "Bergen, K.", dos: "03-22", provider: "Dr. Torres", payer: "Cigna PPO", note: "Tobacco cessation, 8 min. Switched from pt-initiated to structured.", signals: { duration: 8, smoker: true }, before: 112.40, after: 128.10 },
    { id: "C-47982", patient: "Choi, E.", dos: "03-16", provider: "Dr. Torres", payer: "Aetna PPO", note: "Tobacco cessation, 3 min. First-time discussion.", signals: { duration: 3, smoker: true }, before: 112.40, after: 128.10 },
  ],
  "E/M": [
    { id: "C-49201", patient: "Delgado, M.", dos: "03-28", provider: "Dr. Torres", payer: "BCBS PPO", note: "Established pt, 3 moderate problems, total time 31 min.", signals: { emLevel: 4, time: 31 }, before: 168.00, after: 168.00, skipHint: "Not level-5 / under 55 min" },
    { id: "C-49175", patient: "Robledo, F.", dos: "03-26", provider: "Dr. Torres", payer: "United HMO", note: "3 chronic problems, medication refill, 60 min.", signals: { emLevel: 5, time: 60 }, before: 168.00, after: 224.00 },
  ],
  Screening: [
    { id: "C-50042", patient: "Khan, A.", dos: "03-28", provider: "Dr. Torres", payer: "Medicare", note: "Depression screening, PHQ-9 administered and reviewed.", signals: { screening: true }, before: 112.40, after: 130.00 },
    { id: "C-50031", patient: "Vance, P.", dos: "03-27", provider: "Dr. Patel", payer: "BCBS PPO", note: "AUDIT-C administered, negative.", signals: { screening: true }, before: 168.00, after: 186.20 },
  ],
  "Care management": [
    { id: "C-51021", patient: "Oduya, F.", dos: "03-28", provider: "Dr. Torres", payer: "Medicare", note: "20 min non-face-to-face care coordination, 2 chronic conditions.", signals: { ccmTime: 20, chronic: 2 }, before: 0, after: 64.50 },
  ],
  Modifiers: [
    { id: "C-52011", patient: "Reyes, D.", dos: "03-28", provider: "Dr. Torres", payer: "UHC PPO", note: "E/M and procedure same day, modifier 25 warranted.", signals: { sameDay: true, procedure: true }, before: 112.40, after: 143.80 },
    { id: "C-52005", patient: "Franks, B.", dos: "03-27", provider: "Dr. Patel", payer: "UHC PPO", note: "E/M only, no separate procedure.", signals: { sameDay: false, procedure: false }, before: 168.00, after: 168.00, skipHint: "No separate procedure" },
  ],
  Quality: [
    { id: "C-53011", patient: "Ito, K.", dos: "03-28", provider: "Dr. Torres", payer: "BCBS PPO", note: "A1c = 7.8, diabetic pt.", signals: { quality: true }, before: 168.00, after: 168.00 },
  ],
};

function evaluateClaim(rule: Rule, claim: PoolClaim): { fire: boolean; reason?: string } {
  if (!rule.conditions?.length || !rule.actions?.length) return { fire: false, reason: "Rule incomplete" };
  if (claim.skipHint) return { fire: false, reason: claim.skipHint };
  const durCond = rule.conditions.find((c) => /duration|time/i.test(c.field));
  if (durCond) {
    const m = /(\d+)/.exec(durCond.value ?? "3");
    const thresh = m ? parseInt(m[1], 10) : 3;
    if ((claim.signals.duration ?? 99) < thresh) return { fire: false, reason: `Duration <${thresh} min` };
  }
  if (rule.conditions.some((c) => /smok|tobacco|nicotine/i.test(c.field))) {
    if (!claim.signals.smoker) return { fire: false, reason: "Not a current smoker" };
  }
  if (rule.category === "Modifiers" && !claim.signals.procedure) return { fire: false, reason: "No separate procedure" };
  return { fire: true };
}

interface BacktestProps {
  rule: Rule;
  enabledNow: boolean;
  onBack: () => void;
  onEnable: () => void;
}

export const Backtest: React.FC<BacktestProps> = ({ rule, enabledNow, onBack, onEnable }) => {
  const [window, setWindow] = useState<"30" | "90" | "180">("90");
  const [filter, setFilter] = useState<"all" | "fire" | "skip">("all");
  const [showAll, setShowAll] = useState(false);

  const evaluated = useMemo<EvaluatedClaim[]>(() => {
    const pool = CLAIM_POOL[rule.category] ?? CLAIM_POOL["Preventive"];
    const multiplier = window === "30" ? 1 : window === "180" ? 3 : 2;
    const claims: PoolClaim[] = [];
    for (let i = 0; i < multiplier; i++) {
      pool.forEach((c, j) => claims.push({ ...c, id: i === 0 ? c.id : `${c.id}-${i}` }));
    }
    return claims.map((c) => ({ ...c, result: evaluateClaim(rule, c) }));
  }, [rule, window]);

  const fired = evaluated.filter((c) => c.result.fire);
  const skipped = evaluated.filter((c) => !c.result.fire);
  const impact = fired.reduce((s, c) => s + (c.after - c.before), 0);
  const firePct = Math.round((fired.length / Math.max(evaluated.length, 1)) * 100);
  const rateColor = firePct >= 60 ? "green" : firePct >= 30 ? "amber" : "red";

  const visible = filter === "fire" ? fired : filter === "skip" ? skipped : evaluated;
  const shown = showAll ? visible : visible.slice(0, 8);

  return (
    <div className="bre-backtest">
      <div className="bre-bt-intro">
        <span className="kicker">Backtest</span>
        <h3>How would <b>{rule.title}</b> have performed?</h3>
        <p>We replayed this rule against your posted claims. Review the matches, then enable when you&apos;re ready.</p>
      </div>

      <div className="bre-bt-range-bar">
        <div className="bre-seg">
          {(["30", "90", "180"] as const).map((r) => (
            <button key={r} className={window === r ? "on" : ""} onClick={() => setWindow(r)}>{r} days</button>
          ))}
        </div>
        <div className="bre-bt-meta">Across 2 providers · {evaluated.length} claims evaluated</div>
      </div>

      <div className="bre-bt-kpis">
        <div className="bre-kpi">
          <div className="bre-kpi-label">Claims matched</div>
          <div className="bre-kpi-value">{evaluated.length}</div>
          <div className="bre-kpi-foot">{window}-day lookback</div>
        </div>
        <div className={`bre-kpi accent-${rateColor}`}>
          <div className="bre-kpi-label">Would have fired</div>
          <div className="bre-kpi-value">{fired.length} <span className="bre-kpi-pct">· {firePct}%</span></div>
          <div className="bre-kpi-foot">{rule.actions?.length ?? 0} action{rule.actions?.length === 1 ? "" : "s"} per fire</div>
        </div>
        <div className="bre-kpi">
          <div className="bre-kpi-label">Skipped correctly</div>
          <div className="bre-kpi-value">{skipped.length}</div>
          <div className="bre-kpi-foot">No false positives flagged</div>
        </div>
        <div className="bre-kpi accent-pink">
          <div className="bre-kpi-label">Est. impact</div>
          <div className="bre-kpi-value">{impact >= 0 ? "+" : ""}${impact.toFixed(2)}</div>
          <div className="bre-kpi-foot">Revenue over {window}d</div>
        </div>
      </div>

      <div className="bre-bt-toolbar">
        <div className="bre-seg">
          {([
            { k: "all" as const, l: `All (${evaluated.length})` },
            { k: "fire" as const, l: `Would fire (${fired.length})` },
            { k: "skip" as const, l: `Skipped (${skipped.length})` },
          ]).map((t) => (
            <button key={t.k} className={filter === t.k ? "on" : ""} onClick={() => setFilter(t.k)}>{t.l}</button>
          ))}
        </div>
      </div>

      <div className="bre-bt-list">
        {shown.map((c, i) => (
          <div key={c.id + i} className={`bre-bt-claim ${c.result.fire ? "fire" : "skip"}`}>
            <div className="bre-bt-c-left">
              <div className="bre-bt-c-id">{c.id}</div>
              <div className="bre-bt-c-pt">{c.patient} · {c.payer}</div>
              <div className="bre-bt-c-note">&ldquo;{c.note}&rdquo;</div>
              {!c.result.fire && (
                <div className="bre-bt-c-skip">
                  <Icon name="circle_x" size={11} /> {c.result.reason}
                </div>
              )}
            </div>
            <div className="bre-bt-c-mid">
              <div className="bre-bt-c-dos">{c.dos}</div>
              <div className="bre-bt-c-prov">{c.provider}</div>
            </div>
            <div className="bre-bt-c-right">
              {c.result.fire ? (
                <>
                  <div className="bre-bt-c-add">
                    +{rule.actions?.[0]?.value ?? "—"}
                    {(rule.actions?.length ?? 0) > 1 && <span className="bre-bt-c-more"> +{(rule.actions?.length ?? 1) - 1}</span>}
                  </div>
                  <div className="bre-bt-c-amt">
                    <span className="was">${c.before.toFixed(2)}</span>
                    <span className="arrow">→</span>
                    <span className="now">${c.after.toFixed(2)}</span>
                  </div>
                </>
              ) : (
                <>
                  <div className="bre-bt-c-nofire">No change</div>
                  <div className="bre-bt-c-amt muted"><span className="was">${c.before.toFixed(2)}</span></div>
                </>
              )}
            </div>
          </div>
        ))}
        {visible.length > 8 && (
          <button className="bre-bt-more" onClick={() => setShowAll((s) => !s)}>
            {showAll ? "Show less" : `Show ${visible.length - 8} more`}
          </button>
        )}
      </div>

      <div className="bre-bt-activate">
        <div className="bre-bt-activate-copy">
          <div className="bre-bt-a-title">{enabledNow ? "This rule is currently enabled" : "Enable this rule"}</div>
          <div className="bre-bt-a-sub">
            {enabledNow
              ? "It's running on new claims as they post. Pause to stop without deleting."
              : "Start applying to new claims as they post. You can pause anytime."}
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button
            className="bre-btn bre-btn-primary"
            style={enabledNow ? { background: "var(--green-600)", borderColor: "var(--green-600)" } : undefined}
            onClick={() => { if (!enabledNow) onEnable(); }}
          >
            <Icon name="check" size={14} color="#fff" />
            {enabledNow ? "Enabled" : "Enable rule"}
          </button>
          {enabledNow && (
            <button className="bre-btn bre-btn-ghost" onClick={onEnable}>
              <Icon name="close" size={14} /> Pause rule
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
