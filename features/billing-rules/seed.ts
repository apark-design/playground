import type { Rule } from "./types";

export const RULES_SEED: Rule[] = [
  {
    id: "r1",
    title: "Tobacco cessation counseling — 99406",
    description: "When you counsel a patient on tobacco use for 3 or more minutes during a visit, append CPT 99406 so the cessation time is billed.",
    enabled: true, firedLast30: 18, createdAt: "Mar 3, 2026", updatedAt: "Apr 12, 2026",
    category: "Preventive", joiner: "AND",
    conditions: [
      { id: "c1", field: "Smoking status", op: "is", value: "current smoker" },
      { id: "c2", field: "Counseling topic", op: "mentions", value: "tobacco cessation" },
      { id: "c3", field: "Counseling duration", op: "≥", value: "3 minutes" },
    ],
    actions: [
      { id: "a1", type: "add_cpt", label: "Add CPT", value: "99406", note: "Smoking/tobacco cessation counseling, 3–10 min" },
      { id: "a2", type: "add_icd", label: "Add ICD-10", value: "F17.210", note: "Nicotine dependence, cigarettes, uncomplicated" },
    ],
    tests: [
      { input: "Counseled on smoking cessation for 5 minutes during AWV", outcome: "fire" },
      { input: "Patient denied current tobacco use", outcome: "skip" },
      { input: "Asked about smoking but no counseling documented", outcome: "skip" },
    ],
  },
  {
    id: "r2",
    title: "Prolonged E/M service — 99417",
    description: "When an established-patient level-5 visit runs 15+ minutes past the typical time, append 99417 for each additional 15 minutes.",
    enabled: true, firedLast30: 7, createdAt: "Feb 8, 2026", updatedAt: "Apr 01, 2026",
    category: "E/M", joiner: "AND",
    conditions: [
      { id: "c1", field: "Visit type", op: "is", value: "Established patient" },
      { id: "c2", field: "E/M level", op: "is", value: "99215" },
      { id: "c3", field: "Total visit time", op: "≥", value: "55 minutes" },
    ],
    actions: [
      { id: "a1", type: "add_cpt", label: "Add CPT", value: "99417", note: "Prolonged outpatient E/M, each add'l 15 min" },
      { id: "a2", type: "flag_review", label: "Flag for review", value: "Time documentation", note: "Requires supporting time notation in the note" },
    ],
    tests: [
      { input: "60 min level-5 follow-up for poorly controlled diabetes", outcome: "fire" },
      { input: "45 min level-5 follow-up", outcome: "skip" },
    ],
  },
  {
    id: "r3",
    title: "Annual Wellness Visit — G0438 vs G0439",
    description: "For Medicare patients receiving an AWV, use G0438 if this is their first one and G0439 for every subsequent year.",
    enabled: true, firedLast30: 22, createdAt: "Jan 14, 2026", updatedAt: "Mar 20, 2026",
    category: "Preventive", joiner: "AND",
    conditions: [
      { id: "c1", field: "Insurance", op: "is", value: "Medicare" },
      { id: "c2", field: "Visit type", op: "is", value: "Annual Wellness Visit" },
      { id: "c3", field: "Prior AWV in last 24 months", op: "is", value: "false" },
    ],
    actions: [
      { id: "a1", type: "add_cpt", label: "Add HCPCS", value: "G0438", note: "Initial AWV" },
      { id: "a2", type: "branch", label: "Else add", value: "G0439", note: "Subsequent AWV" },
    ],
    tests: [
      { input: "Medicare pt, first AWV since joining practice", outcome: "fire" },
      { input: "Medicare pt, AWV completed 8 months ago", outcome: "skip" },
    ],
  },
  {
    id: "r4",
    title: "Depression screening — 96127",
    description: "When a PHQ-9 is documented during a visit, add the brief emotional/behavioral assessment code 96127.",
    enabled: true, firedLast30: 31, createdAt: "Feb 22, 2026", updatedAt: "Apr 10, 2026",
    category: "Screening", joiner: "AND",
    conditions: [
      { id: "c1", field: "Assessment", op: "contains", value: "PHQ-9" },
      { id: "c2", field: "Score", op: "is documented", value: "any" },
    ],
    actions: [
      { id: "a1", type: "add_cpt", label: "Add CPT", value: "96127", note: "Brief emotional/behavioral assessment" },
      { id: "a2", type: "add_icd", label: "Add ICD-10", value: "Z13.31", note: "Screening for depression" },
    ],
    tests: [
      { input: "PHQ-9 score 8, patient otherwise well", outcome: "fire" },
      { input: "No depression screening mentioned", outcome: "skip" },
    ],
  },
  {
    id: "r5",
    title: "Chronic care management — 99490",
    description: "Trigger CCM billing when the patient has 2+ chronic conditions and at least 20 minutes of non-face-to-face care coordination this month.",
    enabled: true, firedLast30: 9, createdAt: "Mar 11, 2026", updatedAt: "Apr 15, 2026",
    category: "Care management", joiner: "AND",
    conditions: [
      { id: "c1", field: "Chronic conditions on problem list", op: "≥", value: "2" },
      { id: "c2", field: "Non-face-to-face time this month", op: "≥", value: "20 minutes" },
      { id: "c3", field: "Patient consent on file", op: "is", value: "true" },
    ],
    actions: [
      { id: "a1", type: "add_cpt", label: "Add CPT", value: "99490", note: "CCM, first 20 min/month" },
      { id: "a2", type: "flag_review", label: "Add to CCM log", value: "Monthly cap", note: "Only bill once per calendar month" },
    ],
    tests: [
      { input: "HTN + T2DM pt, 25 min care coordination this month", outcome: "fire" },
      { input: "HTN only, 30 min coordination", outcome: "skip" },
    ],
  },
  {
    id: "r6",
    title: "Modifier 25 — sick visit on preventive day",
    description: "When a separate, significant problem-focused E/M is done the same day as a preventive visit, append modifier 25 to the problem-focused code.",
    enabled: true, firedLast30: 14, createdAt: "Jan 30, 2026", updatedAt: "Apr 05, 2026",
    category: "Modifiers", joiner: "AND",
    conditions: [
      { id: "c1", field: "Visit type", op: "includes", value: "Preventive" },
      { id: "c2", field: "Also documented", op: "includes", value: "problem-focused E/M" },
      { id: "c3", field: "Problems are", op: "is", value: "separately identifiable" },
    ],
    actions: [
      { id: "a1", type: "add_modifier", label: "Append modifier", value: "25", note: "To the problem-focused E/M code" },
      { id: "a2", type: "flag_review", label: "Confirm documentation", value: "Separate HPI + A/P required", note: "" },
    ],
    tests: [
      { input: "Physical + acute sinusitis assessment same visit", outcome: "fire" },
      { input: "Physical only", outcome: "skip" },
    ],
  },
  {
    id: "r7",
    title: "Obesity counseling — G0447",
    description: "For Medicare patients with BMI ≥ 30 receiving face-to-face behavioral counseling for obesity, bill G0447 (15-min increments).",
    enabled: false, firedLast30: 0, createdAt: "Apr 02, 2026", updatedAt: "Apr 02, 2026",
    category: "Preventive", joiner: "AND",
    conditions: [
      { id: "c1", field: "Insurance", op: "is", value: "Medicare" },
      { id: "c2", field: "BMI", op: "≥", value: "30" },
      { id: "c3", field: "Counseling type", op: "includes", value: "obesity behavioral" },
    ],
    actions: [
      { id: "a1", type: "add_cpt", label: "Add HCPCS", value: "G0447", note: "Face-to-face behavioral counseling for obesity, 15 min" },
      { id: "a2", type: "add_icd", label: "Add ICD-10", value: "Z71.3", note: "Dietary counseling and surveillance" },
    ],
    tests: [{ input: "Medicare pt, BMI 34, 15 min obesity counseling", outcome: "fire" }],
  },
  {
    id: "r8",
    title: "Advance care planning — 99497",
    description: "When 16+ minutes of advance care planning is documented (with or without an ACP form), bill 99497.",
    enabled: true, firedLast30: 4, createdAt: "Feb 18, 2026", updatedAt: "Mar 28, 2026",
    category: "Care management", joiner: "AND",
    conditions: [
      { id: "c1", field: "ACP discussion time", op: "≥", value: "16 minutes" },
      { id: "c2", field: "Documentation includes", op: "mentions", value: "goals of care OR advance directive" },
    ],
    actions: [
      { id: "a1", type: "add_cpt", label: "Add CPT", value: "99497", note: "ACP, first 30 min" },
      { id: "a2", type: "add_icd", label: "Add ICD-10", value: "Z71.89", note: "Other specified counseling" },
    ],
    tests: [
      { input: "20 min goals-of-care conversation with POLST completion", outcome: "fire" },
      { input: "Brief 'do you have an advance directive?' question only", outcome: "skip" },
    ],
  },
  {
    id: "r9",
    title: "Diabetes A1C + foot exam bundle",
    description: "For diabetic patients whose A1C was drawn and a diabetic foot exam was performed, add the HCPCS Q-codes for quality reporting.",
    enabled: true, firedLast30: 11, createdAt: "Mar 25, 2026", updatedAt: "Apr 09, 2026",
    category: "Quality", joiner: "AND",
    conditions: [
      { id: "c1", field: "Problem list includes", op: "is", value: "Type 2 diabetes" },
      { id: "c2", field: "Lab drawn today", op: "includes", value: "A1C" },
      { id: "c3", field: "Exam includes", op: "mentions", value: "diabetic foot exam" },
    ],
    actions: [
      { id: "a1", type: "add_cpt", label: "Add HCPCS", value: "G8420", note: "BMI documented, normal (quality)" },
      { id: "a2", type: "add_cpt", label: "Add CPT-II", value: "2022F", note: "Dilated retinal eye exam" },
    ],
    tests: [
      { input: "T2DM f/u, A1C ordered, monofilament + visual foot exam", outcome: "fire" },
      { input: "T2DM f/u, A1C ordered, no foot exam documented", outcome: "skip" },
    ],
  },
  {
    id: "r10",
    title: "Telehealth — modifier 95",
    description: "When a visit is conducted via synchronous video, append modifier 95 and use POS 10 (patient home) or POS 02.",
    enabled: true, firedLast30: 26, createdAt: "Jan 05, 2026", updatedAt: "Apr 11, 2026",
    category: "Modifiers", joiner: "AND",
    conditions: [
      { id: "c1", field: "Visit modality", op: "is", value: "Video (synchronous)" },
      { id: "c2", field: "Audio + video", op: "is", value: "true" },
    ],
    actions: [
      { id: "a1", type: "add_modifier", label: "Append modifier", value: "95", note: "Synchronous telemedicine" },
      { id: "a2", type: "set_pos", label: "Set POS", value: "10", note: "Telehealth provided in patient's home" },
    ],
    tests: [
      { input: "Follow-up BP check via Zoom, patient at home", outcome: "fire" },
      { input: "Phone-only check-in, no video", outcome: "skip" },
    ],
  },
];
