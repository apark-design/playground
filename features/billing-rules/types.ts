export interface Condition {
  id: string;
  field: string;
  op: string;
  value: string;
}

export interface Action {
  id: string;
  type: "add_cpt" | "add_icd" | "add_modifier" | "set_pos" | "branch" | "flag_review";
  label: string;
  value: string;
  note?: string;
}

export interface TestCase {
  input: string;
  outcome: "fire" | "skip";
}

export interface Rule {
  id: string;
  title: string;
  description: string;
  enabled: boolean;
  firedLast30: number;
  createdAt: string;
  updatedAt: string;
  category: string;
  joiner: "AND" | "OR";
  conditions: Condition[];
  actions: Action[];
  tests: TestCase[];
}

export interface Proposal {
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

export type EditStep = "preview" | "backtest";
export type Mode = "edit" | "new";

export interface RuleEdits {
  title?: string;
  description?: string;
  category?: string;
  joiner?: "AND" | "OR";
  enabled?: boolean;
  tests?: TestCase[];
  conditions?: Condition[];
  actions?: Action[];
  addConditions?: Condition[];
  addActions?: Action[];
  updateCondition?: Partial<Condition> & { id: string };
  updateSecondCondition?: Partial<Condition> & { id: string };
  __save__?: boolean;
}
