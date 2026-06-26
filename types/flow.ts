/**
 * مسیرنما | MasirNama — Core domain types
 * Single source of truth for the data model. UI and engine both depend on this.
 */

export type Lang = "fa" | "en";
export type Direction = "rtl" | "ltr";
export type ThemePref = "light" | "dark" | "system";

/** Canonical node kinds (language-independent). */
export type NodeType =
  | "start"
  | "end"
  | "screen"
  | "action"
  | "question"
  | "success"
  | "error"
  | "api"
  | "database"
  | "event"
  | "wait"
  | "notification"
  | "payment"
  | "external"
  | "note";

export type NodeStatus =
  | "draft"
  | "ready"
  | "in-progress"
  | "blocked"
  | "done"
  | "deprecated";

export type Priority = "low" | "medium" | "high" | "critical";

/** Free-form, language-agnostic metadata captured from DSL fields. */
export interface NodeMeta {
  description?: string;
  action?: string;
  owner?: string;
  status?: NodeStatus;
  priority?: Priority;
  api?: string;
  event?: string;
  data?: string;
  condition?: string;
  platform?: string;
  risk?: string;
  note?: string;
  acceptance?: string;
  url?: string;
  tag?: string;
  result?: string;
  constraint?: string;
  dependency?: string;
  assumption?: string;
  openQuestion?: string;
  testScenario?: string;
  /** Any unrecognised key:value pairs are preserved here (never dropped). */
  extra?: Record<string, string>;
}

export interface FlowNode {
  id: string;
  title: string;
  type: NodeType;
  meta: NodeMeta;
  groupId?: string;
  roleId?: string;
  /** Layout position (filled by the auto-layout pass). */
  position: { x: number; y: number };
  /** 1-based source line in the DSL, for "jump to error". */
  sourceLine: number;
  warnings: string[];
}

export type EdgeKind = "default" | "success" | "error" | "back";

export interface FlowEdge {
  id: string;
  source: string; // node id
  target: string; // node id
  label: string;
  kind: EdgeKind;
  sourceLine: number;
  /** True when an endpoint references an undefined node. */
  dangling?: boolean;
}

export interface FlowGroup {
  id: string;
  title: string;
}

export interface FlowRole {
  id: string;
  title: string;
}

export interface FlowSettings {
  language?: Lang;
  direction?: Direction;
  status?: NodeStatus;
  owner?: string;
  title?: string;
}

export type ValidationLevel = "error" | "warning" | "info";

export interface ValidationMessage {
  id: string;
  level: ValidationLevel;
  message: string;
  line?: number;
  targetId?: string;
  suggestion?: string;
}

export interface Flow {
  id: string;
  title: string;
  language: Lang;
  direction: Direction;
  createdAt: number;
  updatedAt: number;
  nodes: FlowNode[];
  edges: FlowEdge[];
  groups: FlowGroup[];
  roles: FlowRole[];
  settings: FlowSettings;
  validation: ValidationMessage[];
}

/** Output of the parser before validation runs. */
export interface ParseResult {
  flow: Flow;
  /** Parse-time diagnostics (syntax-level). */
  messages: ValidationMessage[];
  /** Detected dominant language of the source. */
  detectedLanguage: Lang;
  /** True when both keyword sets were mixed noticeably. */
  mixedLanguage: boolean;
}
