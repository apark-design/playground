"use client";
import React from "react";
import { Icon } from "./icons";
import type { Rule, Condition, Action, TestCase } from "../types";

function actionIcon(type: Action["type"]): string {
  const map: Record<string, string> = {
    add_cpt: "description",
    add_icd: "code_tag",
    add_modifier: "flag",
    set_pos: "flag",
    branch: "rules",
    flag_review: "help",
  };
  return map[type] ?? "bolt";
}

interface ClauseProps {
  idx?: string;
  pending?: boolean;
  onRemove?: () => void;
  action?: Action["type"];
  children: React.ReactNode;
}

const Clause: React.FC<ClauseProps> = ({ idx, pending, onRemove, action, children }) => (
  <div className={`bre-clause${action ? " action" : ""}${pending ? " pending" : ""}`}>
    {action ? (
      <div className="ico"><Icon name={actionIcon(action)} size={14} /></div>
    ) : (
      <div className="idx">{idx}</div>
    )}
    <div className="body">{children}</div>
    {onRemove && (
      <div className="cl-actions">
        <button className="bre-icon-btn danger" onClick={onRemove} title="Remove">
          <Icon name="trash" size={13} />
        </button>
      </div>
    )}
  </div>
);

interface ConditionsBlockProps {
  conditions: Condition[];
  joiner: string;
  onRemove?: (id: string) => void;
  pendingIds?: Set<string>;
}

const ConditionsBlock: React.FC<ConditionsBlockProps> = ({ conditions, joiner, onRemove, pendingIds }) => (
  <>
    <div className="bre-section-label">
      <span>When all of these are true</span>
      <span className="bre-pill-count">{conditions.length}</span>
    </div>
    <div className="bre-block">
      {conditions.map((c, i) => (
        <React.Fragment key={c.id}>
          <Clause
            idx={`C${i + 1}`}
            pending={pendingIds?.has(c.id)}
            onRemove={onRemove ? () => onRemove(c.id) : undefined}
          >
            <span className="field">{c.field}</span>
            <span className="op">{c.op}</span>
            <span className="val">{c.value}</span>
          </Clause>
          {i < conditions.length - 1 && (
            <div className="bre-joiner">
              <span className="line" /><span className="word">{joiner}</span><span className="line" />
            </div>
          )}
        </React.Fragment>
      ))}
      {conditions.length === 0 && (
        <div style={{ padding: "18px", textAlign: "center", color: "var(--fg-tertiary)", fontSize: 12.5, border: "1px dashed var(--border-default)", borderRadius: 8 }}>
          No conditions yet
        </div>
      )}
      <button className="bre-add-clause" style={{ marginTop: conditions.length ? 6 : 0 }}>
        <Icon name="plus" size={14} /> Add condition
      </button>
    </div>
  </>
);

interface ActionsBlockProps {
  actions: Action[];
  onRemove?: (id: string) => void;
  pendingIds?: Set<string>;
}

const ActionsBlock: React.FC<ActionsBlockProps> = ({ actions, onRemove, pendingIds }) => (
  <>
    <div className="bre-section-label">
      <span>Then do this</span>
      <span className="bre-pill-count">{actions.length}</span>
    </div>
    <div className="bre-block">
      {actions.map((a) => (
        <Clause
          key={a.id}
          action={a.type}
          pending={pendingIds?.has(a.id)}
          onRemove={onRemove ? () => onRemove(a.id) : undefined}
        >
          <span className="field">{a.label}</span>{" "}
          <span className="val code">{a.value}</span>
          {a.note && <div style={{ fontSize: 12, color: "var(--fg-secondary)", marginTop: 3, lineHeight: 1.4 }}>{a.note}</div>}
        </Clause>
      ))}
      {actions.length === 0 && (
        <div style={{ padding: "18px", textAlign: "center", color: "var(--fg-tertiary)", fontSize: 12.5, border: "1px dashed var(--border-default)", borderRadius: 8 }}>
          No actions yet
        </div>
      )}
      <button className="bre-add-clause" style={{ marginTop: actions.length ? 6 : 0 }}>
        <Icon name="plus" size={14} /> Add action
      </button>
    </div>
  </>
);

interface TestCardProps {
  tests: TestCase[];
  enabled: boolean;
}

const TestCard: React.FC<TestCardProps> = ({ tests, enabled }) => (
  <div className="bre-test-card">
    <div className="bre-test-card-head">
      <div className={`dot${enabled ? "" : " off"}`} />
      <h4>Example matches</h4>
      <div className="stat">{tests.filter((t) => t.outcome === "fire").length} of {tests.length} would fire</div>
    </div>
    <div className="bre-test-body">
      {tests.map((t, i) => (
        <div key={i} className="bre-test-row">
          <Icon name="description" size={14} color="var(--fg-tertiary)" />
          <div className="trigger"><b>Note:</b> &ldquo;{t.input}&rdquo;</div>
          <div className={`bre-outcome ${t.outcome}`}>{t.outcome === "fire" ? "Fires" : "Skips"}</div>
        </div>
      ))}
    </div>
  </div>
);

interface RulePreviewProps {
  rule: Rule | null;
  pending?: Set<string>;
  onToggle?: (id: string) => void;
  onRemoveCondition?: (id: string) => void;
  onRemoveAction?: (id: string) => void;
  isNew?: boolean;
}

export const RulePreview: React.FC<RulePreviewProps> = ({
  rule, pending, onToggle, onRemoveCondition, onRemoveAction, isNew,
}) => {
  if (!rule) {
    return (
      <div className="bre-preview-inner">
        <div className="bre-rule-placeholder">
          <div className="glyph"><Icon name="rules" size={28} /></div>
          <div className="kicker">No rule selected</div>
          <div>Pick a rule from the list, or start a new one in the chat.</div>
        </div>
      </div>
    );
  }

  return (
    <div className="bre-preview-inner">
      <div className={`bre-rule-card${isNew ? " highlight" : ""}`}>
        <div className="bre-rule-card-head">
          <h3>{rule.title || <span style={{ color: "var(--fg-tertiary)" }}>Untitled rule</span>}</h3>
          <div className="desc">{rule.description || <span style={{ color: "var(--fg-tertiary)" }}>Describe the rule in the chat to fill this in.</span>}</div>
          <div className="meta">
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
              <span
                className={`bre-switch sm${rule.enabled ? " on" : ""}`}
                onClick={() => onToggle?.(rule.id)}
              />
              {rule.enabled ? "Enabled" : "Paused"}
            </span>
            {rule.category && <><span className="sep">•</span><span>{rule.category}</span></>}
            {rule.firedLast30 > 0 && <><span className="sep">•</span><span>Fired {rule.firedLast30}× in 30 days</span></>}
          </div>
        </div>
        <ConditionsBlock
          conditions={rule.conditions}
          joiner={rule.joiner}
          onRemove={onRemoveCondition}
          pendingIds={pending}
        />
        <ActionsBlock
          actions={rule.actions}
          onRemove={onRemoveAction}
          pendingIds={pending}
        />
        <div className="bre-rule-meta-foot">
          <span><Icon name="history" size={12} /> Created {rule.createdAt ?? "just now"}</span>
          <span className="sep">•</span>
          <span>Updated {rule.updatedAt ?? "just now"}</span>
          <span className="sep">•</span>
          <span>Rule ID <code>{rule.id}</code></span>
        </div>
      </div>
      {rule.tests && rule.tests.length > 0 && <TestCard tests={rule.tests} enabled={rule.enabled} />}
    </div>
  );
};
