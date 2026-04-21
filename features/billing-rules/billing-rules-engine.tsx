"use client";
import React, { useCallback, useRef, useState } from "react";
import "./billing-rules.css";
import { RULES_SEED } from "./seed";
import { RulesList } from "./components/rules-list";
import { RulePreview } from "./components/rule-preview";
import { Chat } from "./components/chat";
import { Backtest } from "./components/backtest";
import { Composer } from "./components/composer";
import { Icon } from "./components/icons";
import type { Rule, RuleEdits, EditStep, Mode } from "./types";

const EMPTY_RULE: Rule = {
  id: "new",
  title: "",
  description: "",
  enabled: true,
  category: "",
  joiner: "AND",
  conditions: [],
  actions: [],
  tests: [],
  firedLast30: 0,
  createdAt: "today",
  updatedAt: "just now",
};

function applyEdit(rule: Rule, edits: RuleEdits): Rule {
  const next = { ...rule };
  (["title", "description", "category", "joiner", "enabled", "tests"] as const).forEach((k) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if ((edits as any)[k] !== undefined) (next as any)[k] = (edits as any)[k];
  });
  if (edits.conditions && Array.isArray(edits.conditions)) next.conditions = edits.conditions;
  if (edits.actions && Array.isArray(edits.actions)) next.actions = edits.actions;
  if (edits.addConditions) next.conditions = [...next.conditions, ...edits.addConditions];
  if (edits.addActions) next.actions = [...next.actions, ...edits.addActions];
  if (edits.updateCondition) {
    next.conditions = next.conditions.map((c) =>
      c.id === edits.updateCondition!.id ? { ...c, ...edits.updateCondition } : c
    );
  }
  if (edits.updateSecondCondition) {
    next.conditions = next.conditions.map((c) =>
      c.id === edits.updateSecondCondition!.id ? { ...c, ...edits.updateSecondCondition } : c
    );
  }
  return next;
}

function collectPendingIds(edits: RuleEdits): Set<string> {
  const ids = new Set<string>();
  (edits.addConditions ?? []).forEach((c) => ids.add(c.id));
  (edits.addActions ?? []).forEach((a) => ids.add(a.id));
  if (edits.updateCondition) ids.add(edits.updateCondition.id);
  if (edits.updateSecondCondition) ids.add(edits.updateSecondCondition.id);
  (edits.conditions ?? []).forEach((c) => c.id && ids.add(c.id));
  (edits.actions ?? []).forEach((a) => a.id && ids.add(a.id));
  return ids;
}

export function BillingRulesEngine() {
  const [rules, setRules] = useState<Rule[]>(() => RULES_SEED);
  const [mode, setMode] = useState<Mode>("edit");
  const [activeId, setActiveId] = useState("r1");
  const [editStep, setEditStep] = useState<EditStep>("preview");
  const [draftRule, setDraftRule] = useState<Rule>(EMPTY_RULE);
  const [pendingIds, setPendingIds] = useState<Set<string>>(new Set());
  const [showDemoBanner, setShowDemoBanner] = useState(true);
  const [showTzBanner, setShowTzBanner] = useState(true);
  const pendingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activeRule = mode === "new" ? draftRule : (rules.find((r) => r.id === activeId) ?? rules[0]);

  const handleApplyEdit = useCallback((edits: RuleEdits) => {
    setPendingIds(collectPendingIds(edits));
    if (mode === "new") {
      setDraftRule((r) => applyEdit(r, edits));
    } else {
      setRules((rs) => rs.map((r) => r.id === activeId ? applyEdit(r, edits) : r));
    }
    if (pendingTimer.current) clearTimeout(pendingTimer.current);
    pendingTimer.current = setTimeout(() => setPendingIds(new Set()), 1800);
  }, [mode, activeId]);

  const handleSave = useCallback(() => {
    if (mode === "new") {
      const saved: Rule = { ...draftRule, id: "r" + (rules.length + 1), firedLast30: 0, createdAt: "today", updatedAt: "just now" };
      setRules((rs) => [saved, ...rs]);
      setActiveId(saved.id);
      setMode("edit");
      setDraftRule(EMPTY_RULE);
    }
  }, [mode, draftRule, rules.length]);

  const handleShipProposal = useCallback((rule: Partial<Rule>, keepEditing = false) => {
    const saved: Rule = { ...EMPTY_RULE, ...rule, id: "r" + (rules.length + 1), enabled: !keepEditing, firedLast30: 0, createdAt: "today", updatedAt: "just now" } as Rule;
    setRules((rs) => [saved, ...rs]);
    setActiveId(saved.id);
    setMode("edit");
    setDraftRule(EMPTY_RULE);
  }, [rules.length]);

  const handleCancelNew = useCallback(() => { setMode("edit"); setDraftRule(EMPTY_RULE); }, []);
  const handleToggle = useCallback((id: string) => {
    setRules((rs) => rs.map((r) => r.id === id ? { ...r, enabled: !r.enabled } : r));
  }, []);
  const handleRemoveCondition = useCallback((cid: string) => {
    if (mode === "new") {
      setDraftRule((r) => ({ ...r, conditions: r.conditions.filter((c) => c.id !== cid) }));
    } else {
      setRules((rs) => rs.map((r) => r.id === activeId ? { ...r, conditions: r.conditions.filter((c) => c.id !== cid) } : r));
    }
  }, [mode, activeId]);
  const handleRemoveAction = useCallback((aid: string) => {
    if (mode === "new") {
      setDraftRule((r) => ({ ...r, actions: r.actions.filter((a) => a.id !== aid) }));
    } else {
      setRules((rs) => rs.map((r) => r.id === activeId ? { ...r, actions: r.actions.filter((a) => a.id !== aid) } : r));
    }
  }, [mode, activeId]);
  const handleSelectRule = useCallback((id: string) => {
    setMode("edit"); setActiveId(id); setEditStep("preview"); setPendingIds(new Set());
  }, []);
  const handleNewRule = useCallback(() => {
    setMode("new"); setDraftRule(EMPTY_RULE); setPendingIds(new Set());
  }, []);

  const chatEl = (
    <Chat
      key={mode === "new" ? "new" : activeRule.id}
      mode={mode}
      rule={activeRule}
      onApplyEdit={handleApplyEdit}
      onSave={handleSave}
    />
  );

  const previewEl = (
    <section className="bre-preview">
      <header className="bre-preview-header">
        <div className="title-box">
          <span className="kicker">
            {mode === "new" ? "New rule preview" : editStep === "backtest" ? "Backtest" : "Rule preview"}
          </span>
          <h2>{activeRule?.title || "Untitled rule"}</h2>
        </div>
        <div className="bre-ph-actions">
          {mode === "edit" && editStep === "preview" && (
            <>
              <button className="bre-btn bre-btn-ghost"><Icon name="copy" size={14} /> Duplicate</button>
              <button className="bre-btn bre-btn-danger"><Icon name="trash" size={14} /> Delete</button>
              <button className="bre-btn bre-btn-primary" onClick={() => setEditStep("backtest")}>
                Next: Backtest <Icon name="chevron_right" size={14} color="#fff" />
              </button>
            </>
          )}
          {mode === "edit" && editStep === "backtest" && (
            <button className="bre-btn bre-btn-ghost" onClick={() => setEditStep("preview")}>
              <Icon name="chevron_right" size={14} style={{ transform: "rotate(180deg)" }} /> Back to preview
            </button>
          )}
          {mode === "new" && (
            <>
              <button className="bre-btn bre-btn-ghost" onClick={() => { setMode("edit"); setDraftRule(EMPTY_RULE); }}>
                <Icon name="close" size={14} /> Cancel
              </button>
              <button
                className="bre-btn bre-btn-primary"
                disabled={!activeRule.title || activeRule.conditions.length === 0}
                onClick={handleSave}
              >
                <Icon name="check" size={14} color="#fff" /> Save &amp; enable
              </button>
            </>
          )}
        </div>
      </header>
      <div className="bre-preview-scroll">
        {editStep === "backtest" && mode === "edit" ? (
          <Backtest
            rule={activeRule}
            enabledNow={activeRule.enabled}
            onBack={() => setEditStep("preview")}
            onEnable={() => handleToggle(activeRule.id)}
          />
        ) : (
          <RulePreview
            rule={activeRule}
            pending={pendingIds}
            onToggle={handleToggle}
            onRemoveCondition={handleRemoveCondition}
            onRemoveAction={handleRemoveAction}
            isNew={mode === "new"}
          />
        )}
      </div>
    </section>
  );

  const listEl = (
    <RulesList
      rules={rules}
      activeId={mode === "new" ? null : activeId}
      onSelect={handleSelectRule}
      onToggle={handleToggle}
      onNew={handleNewRule}
    />
  );

  return (
    <div className="bre">
      <div className="bre-page-head">
        <div>
          <h1>Billing Rules</h1>
          <div className="bre-hint">Automate coding suggestions and billing actions at the point of encounter. Build rules with AI or from scratch.</div>
        </div>
      </div>

      {(showDemoBanner || showTzBanner) && (
        <div className="bre-banners">
          {showDemoBanner && (
            <div className="bre-banner">
              <span className="bre-ico" />
              <div className="bre-body">You are in the demo environment, any changes you make will be lost once you log out.</div>
              <button className="bre-close" onClick={() => setShowDemoBanner(false)} title="Dismiss">
                <Icon name="close" size={14} />
              </button>
            </div>
          )}
          {showTzBanner && (
            <div className="bre-banner">
              <span className="bre-ico" />
              <div className="bre-body">Rules are evaluated in your practice&apos;s timezone. Set your site&apos;s timezone <a href="#">here</a> to ensure correct scheduling windows.</div>
              <button className="bre-close" onClick={() => setShowTzBanner(false)} title="Dismiss">
                <Icon name="close" size={14} />
              </button>
            </div>
          )}
        </div>
      )}

      <div className={`bre-workspace${mode === "new" ? " composing" : ""}`}>
        {mode === "new" ? (
          <Composer onCancel={handleCancelNew} onShip={handleShipProposal} />
        ) : (
          <>{listEl}{chatEl}{previewEl}</>
        )}
      </div>
    </div>
  );
}
