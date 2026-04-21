"use client";
import React, { useEffect, useRef, useState } from "react";
import { Icon } from "./icons";
import type { Rule, RuleEdits } from "../types";

// ---- Scripted conversation flows ----

interface EditSummaryItem { type: "add" | "change" | "neutral"; text: string; }
interface ChatTurn {
  user?: string;
  ai: string;
  edits?: RuleEdits;
  editSummary?: EditSummaryItem[];
  quickReplies?: string[];
  matches?: RegExp;
}

const CREATE_FLOW: ChatTurn[] = [
  {
    user: "I want a rule that flags 99406 any time I document tobacco cessation counseling for 3+ minutes.",
    ai: "Got it. I'll set up a rule that adds CPT <b>99406</b> (tobacco cessation counseling, 3–10 min) when you document counseling time. I've drafted the first two conditions — does this look right?",
    edits: {
      title: "Tobacco cessation counseling — 99406",
      description: "Add CPT 99406 when tobacco cessation counseling of 3+ minutes is documented.",
      category: "Preventive",
      conditions: [
        { id: "nc1", field: "Counseling topic", op: "mentions", value: "tobacco cessation" },
        { id: "nc2", field: "Counseling duration", op: "≥", value: "3 minutes" },
      ],
      actions: [
        { id: "na1", type: "add_cpt", label: "Add CPT", value: "99406", note: "Smoking/tobacco cessation counseling, 3–10 min" },
      ],
    },
    editSummary: [
      { type: "add", text: "Set title and category" },
      { type: "add", text: "Added 2 conditions and 1 action" },
    ],
    quickReplies: ["Only fire for current smokers", "Also add ICD F17.210", "Looks good — save it"],
  },
  {
    matches: /current smoker/i,
    ai: "Good call. I've added a condition so the rule only fires when the chart lists the patient as a current smoker. That will cut down on false positives during screening-only conversations.",
    edits: {
      addConditions: [{ id: "nc3", field: "Smoking status", op: "is", value: "current smoker" }],
    },
    editSummary: [{ type: "add", text: "Added condition: Smoking status is current smoker" }],
    quickReplies: ["Also add ICD F17.210", "Looks good — save it"],
  },
  {
    matches: /icd|f17/i,
    ai: "Done — added ICD-10 <b>F17.210</b> (nicotine dependence, cigarettes) as a second action so the diagnosis code comes through automatically.",
    edits: {
      addActions: [{ id: "na2", type: "add_icd", label: "Add ICD-10", value: "F17.210", note: "Nicotine dependence, cigarettes, uncomplicated" }],
    },
    editSummary: [{ type: "add", text: "Added action: Add ICD-10 F17.210" }],
    quickReplies: ["Looks good — save it", "Add age gate (patient ≥ 18)"],
  },
  {
    matches: /save|done|looks good/i,
    ai: "Rule saved and enabled. It'll run the next time a matching note comes through.",
    edits: { __save__: true },
    editSummary: [{ type: "neutral", text: "Rule saved and enabled" }],
    quickReplies: [],
  },
];

const EDIT_FLOWS: Record<string, { welcome: string; suggestedPrompts: string[]; turns: ChatTurn[] }> = {
  r1: {
    welcome: "This rule adds <b>99406</b> when you counsel a current smoker for 3+ minutes. What would you like to change?",
    suggestedPrompts: ["Include vaping as a tobacco type", "Also fire for 99407 when >10 min", "Stop firing if the patient is under 18"],
    turns: [
      {
        matches: /vape|vaping|e-cig/i,
        ai: "Good catch. I've loosened the <b>Counseling topic</b> condition to also match vaping and e-cigarettes, and expanded <b>Smoking status</b> to include vape users.",
        edits: {
          updateCondition: { id: "c2", field: "Counseling topic", op: "mentions", value: "tobacco, vaping, or e-cigarettes" },
          updateSecondCondition: { id: "c1", field: "Tobacco/nicotine use", op: "is", value: "current (any form)" },
        },
        editSummary: [
          { type: "change", text: "Broadened counseling topic to include vaping" },
          { type: "change", text: "Renamed 'Smoking status' to 'Tobacco/nicotine use'" },
        ],
        quickReplies: ["Also fire for 99407 when >10 min", "Save changes"],
      },
      {
        matches: /99407|10 min/i,
        ai: "Added a branching action. The rule will pick <b>99406</b> for 3–9 minutes and <b>99407</b> for 10+ minutes based on the documented counseling time.",
        edits: {
          addActions: [{ id: "na-r1", type: "branch", label: "Else add CPT", value: "99407", note: "Smoking/tobacco cessation counseling, >10 min" }],
        },
        editSummary: [{ type: "add", text: "Added branching action for 99407" }],
        quickReplies: ["Save changes", "Stop firing if the patient is under 18"],
      },
      {
        matches: /under 18|minor|age/i,
        ai: "Added an age gate. The rule now skips patients under 18 — 99406 has payer-specific rules for adolescents that you can handle separately.",
        edits: { addConditions: [{ id: "nc-r1-age", field: "Patient age", op: "≥", value: "18 years" }] },
        editSummary: [{ type: "add", text: "Added condition: Patient age ≥ 18 years" }],
        quickReplies: ["Save changes"],
      },
      {
        matches: /save|done/i,
        ai: "Changes saved. The next time a matching note comes through, the updated rule will run.",
        edits: { __save__: true },
        editSummary: [{ type: "neutral", text: "Rule updated and re-enabled" }],
        quickReplies: [],
      },
    ],
  },
};

const DEFAULT_FALLBACK = "I can help you change the conditions, add or remove actions, or swap in different codes. Try one of the suggestions below — or describe what you want in plain English.";

function findTurn(turns: ChatTurn[], text: string, step: number): { turn: ChatTurn; newStep: number } | null {
  if (step < turns.length && !turns[step].matches) {
    return { turn: turns[step], newStep: step + 1 };
  }
  for (let i = 0; i < turns.length; i++) {
    const t = turns[i];
    if (t.matches && t.matches.test(text)) {
      return { turn: t, newStep: Math.max(step, i + 1) };
    }
  }
  return null;
}

// ---- Chat component ----

interface ChatMsg { who: "user" | "ai"; text: string; editSummary?: EditSummaryItem[]; }

interface ChatProps {
  mode: "edit" | "new";
  rule: Rule;
  onApplyEdit: (edits: RuleEdits) => void;
  onSave: () => void;
}

export const Chat: React.FC<ChatProps> = ({ mode, rule, onApplyEdit, onSave }) => {
  const flow = mode === "new"
    ? { turns: CREATE_FLOW, welcome: null, suggestedPrompts: [] as string[] }
    : (EDIT_FLOWS[rule.id] ?? {
        turns: [] as ChatTurn[],
        welcome: `This rule — <b>${rule.title}</b> — has ${rule.conditions.length} conditions and ${rule.actions.length} actions. What would you like to change?`,
        suggestedPrompts: ["Add another condition", "Swap the CPT code", "Pause this rule"],
      });

  const [msgs, setMsgs] = useState<ChatMsg[]>([]);
  const [step, setStep] = useState(0);
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState("");
  const [quickReplies, setQuickReplies] = useState<string[]>(flow.suggestedPrompts);
  const scrollRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMsgs([]);
    setStep(0);
    setTyping(false);
    setDraft("");
    setQuickReplies(flow.suggestedPrompts);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, rule.id]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [msgs, typing, quickReplies]);

  const send = (text: string) => {
    if (!text.trim() || typing) return;
    setMsgs((m) => [...m, { who: "user", text }]);
    setQuickReplies([]);
    setTyping(true);
    if (boxRef.current) boxRef.current.innerText = "";
    setDraft("");

    const match = findTurn(flow.turns, text, step);
    setTimeout(() => {
      if (match) {
        const t = match.turn;
        if (t.edits) onApplyEdit(t.edits);
        if (t.edits?.__save__) onSave();
        setMsgs((m) => [...m, { who: "ai", text: t.ai, editSummary: t.editSummary }]);
        setQuickReplies(t.quickReplies ?? []);
        setStep(match.newStep);
      } else {
        setMsgs((m) => [...m, { who: "ai", text: DEFAULT_FALLBACK }]);
        setQuickReplies(flow.suggestedPrompts);
      }
      setTyping(false);
    }, 650);
  };

  return (
    <section className="bre-chat">
      <div className="bre-chat-header">
        <div className="bre-chat-mark">
          <Icon name="sparkle" size={16} color="#fff" />
        </div>
        <div className="bre-chat-title">
          <h2>{mode === "new" ? "New rule" : "Edit rule"}</h2>
          <div className="sub">Describe it in plain English — AI builds it on the right.</div>
        </div>
        <span className="bre-chat-pill">Beta</span>
      </div>

      <div className="bre-chat-scroll" ref={scrollRef}>
        {flow.welcome && msgs.length === 0 && (
          <div className="bre-chat-welcome">
            <span className="kicker">{mode === "new" ? "Describe a billing rule" : "Editing this rule"}</span>
            <span dangerouslySetInnerHTML={{ __html: flow.welcome }} />
          </div>
        )}
        {mode === "new" && msgs.length === 0 && (
          <div className="bre-quick-replies">
            <div className="bre-qr-label">Try one of these</div>
            {[
              "I want a rule that flags 99406 any time I document tobacco cessation counseling for 3+ minutes.",
              "Add modifier 25 to problem-focused E/M on the same day as a physical.",
              "Bill 99497 whenever advance care planning runs 16+ minutes.",
            ].map((p, i) => (
              <button key={i} className="bre-qr" onClick={() => send(p)}>
                <Icon name="sparkle" size={14} /><span>{p}</span>
              </button>
            ))}
          </div>
        )}

        {msgs.map((msg, i) => (
          <div key={i} className={`bre-msg ${msg.who}`}>
            <div className="who">{msg.who === "user" ? "You" : "Athelas AI"}</div>
            <div className="bre-bubble" dangerouslySetInnerHTML={{ __html: msg.text }} />
            {msg.editSummary && (
              <div className="bre-edit-summary">
                {msg.editSummary.map((e, j) => (
                  <div key={j} className="bre-edit-line">
                    <span className={`dot${e.type === "change" ? " change" : e.type === "neutral" ? " neutral" : ""}`} />
                    <span dangerouslySetInnerHTML={{ __html: e.text }} />
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}

        {typing && (
          <div className="bre-msg ai">
            <div className="who">Athelas AI</div>
            <div className="bre-bubble">
              <div className="bre-typing">
                <span /><span /><span />
              </div>
            </div>
          </div>
        )}

        {!typing && quickReplies.length > 0 && (
          <div className="bre-quick-replies">
            <div className="bre-qr-label">Suggestions</div>
            {quickReplies.map((qr, i) => (
              <button key={i} className="bre-qr" onClick={() => send(qr)}>
                <Icon name="chevron_right" size={13} /><span>{qr}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="bre-chat-input">
        <div
          className="box"
          contentEditable
          suppressContentEditableWarning
          ref={boxRef}
          data-placeholder="Describe a change…"
          onInput={(e) => setDraft(e.currentTarget.innerText)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send(e.currentTarget.innerText);
            }
          }}
        />
        <button
          className="bre-chat-send"
          disabled={!draft.trim() || typing}
          onClick={() => send(boxRef.current?.innerText ?? "")}
        >
          <Icon name="arrow_up" size={16} color="#fff" />
        </button>
      </div>
    </section>
  );
};
