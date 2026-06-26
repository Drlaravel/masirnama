/**
 * Bilingual keyword tables for the MasirNama DSL.
 *
 * Design note: the parser is keyword-driven, not indentation-driven, because the
 * product spec's own examples are written flat (no indentation). A `key: value`
 * line is classified by *what the key is*, in the current parsing context.
 */
import type { NodeType, NodeStatus, Priority, Direction, Lang } from "@/types/flow";

/** Normalise a key for matching: trim, collapse spaces, lowercase, drop ZWNJ. */
export function normKey(s: string): string {
  return s
    .replace(/\u200c/g, " ") // ZWNJ -> space (Persian half-space)
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

/** node-type keyword -> canonical type */
export const NODE_TYPE_WORDS: Record<string, NodeType> = {
  // Persian
  "شروع": "start",
  "پایان": "end",
  "صفحه": "screen",
  "کار": "action",
  "سوال": "question",
  "سؤال": "question",
  "موفق": "success",
  "خطا": "error",
  "دیتابیس": "database",
  "پایگاه داده": "database",
  "رویداد": "event",
  "انتظار": "wait",
  "اعلان": "notification",
  "پرداخت": "payment",
  "خارجی": "external",
  "یادداشت": "note",
  "api": "api",
  // English
  "start": "start",
  "end": "end",
  "screen": "screen",
  "action": "action",
  "question": "question",
  "success": "success",
  "error": "error",
  "database": "database",
  "event": "event",
  "wait": "wait",
  "notification": "notification",
  "payment": "payment",
  "external": "external",
  "note": "note",
};

/** Words that ALSO appear as field keys — need context/heuristics to resolve. */
export const AMBIGUOUS_TYPE_WORDS = new Set(["api", "رویداد", "event", "یادداشت", "note"]);

/** structural keywords */
export const STRUCT_WORDS: Record<string, "settings" | "group" | "role"> = {
  "تنظیمات": "settings",
  "settings": "settings",
  "گروه": "group",
  "group": "group",
  "نقش": "role",
  "role": "role",
};

/** field key -> canonical meta field */
export const FIELD_WORDS: Record<string, keyof import("@/types/flow").NodeMeta> = {
  // Persian
  "توضیح": "description",
  "اکشن": "action",
  "مالک": "owner",
  "وضعیت": "status",
  "اولویت": "priority",
  "api": "api",
  "رویداد": "event",
  "داده": "data",
  "شرط": "condition",
  "پلتفرم": "platform",
  "ریسک": "risk",
  "معیار پذیرش": "acceptance",
  "لینک": "url",
  "تگ": "tag",
  "نتیجه": "result",
  "محدودیت": "constraint",
  "وابستگی": "dependency",
  "فرض": "assumption",
  "سوال باز": "openQuestion",
  "سناریوی تست": "testScenario",
  "یادداشت": "note",
  // English
  "description": "description",
  "action": "action",
  "owner": "owner",
  "status": "status",
  "priority": "priority",
  "event": "event",
  "data": "data",
  "condition": "condition",
  "platform": "platform",
  "note": "note",
  "risk": "risk",
  "acceptance": "acceptance",
  "url": "url",
  "tag": "tag",
  "result": "result",
  "constraint": "constraint",
  "dependency": "dependency",
  "assumption": "assumption",
  "open question": "openQuestion",
  "test scenario": "testScenario",
};

/** settings key -> canonical settings field */
export const SETTINGS_WORDS: Record<string, "language" | "direction" | "status" | "owner" | "title"> = {
  "زبان": "language",
  "جهت": "direction",
  "وضعیت": "status",
  "مالک": "owner",
  "عنوان": "title",
  "language": "language",
  "direction": "direction",
  "status": "status",
  "owner": "owner",
  "title": "title",
};

export const STATUS_WORDS: Record<string, NodeStatus> = {
  "پیش‌نویس": "draft",
  "پیش نویس": "draft",
  "آماده": "ready",
  "در حال انجام": "in-progress",
  "مسدود": "blocked",
  "انجام شده": "done",
  "منسوخ": "deprecated",
  "draft": "draft",
  "ready": "ready",
  "in progress": "in-progress",
  "in-progress": "in-progress",
  "blocked": "blocked",
  "done": "done",
  "deprecated": "deprecated",
};

export const PRIORITY_WORDS: Record<string, Priority> = {
  "کم": "low",
  "متوسط": "medium",
  "بالا": "high",
  "بحرانی": "critical",
  "low": "low",
  "medium": "medium",
  "high": "high",
  "critical": "critical",
};

export const DIRECTION_WORDS: Record<string, Direction> = {
  "راست به چپ": "rtl",
  "راست‌به‌چپ": "rtl",
  "rtl": "rtl",
  "right-to-left": "rtl",
  "چپ به راست": "ltr",
  "چپ‌به‌راست": "ltr",
  "ltr": "ltr",
  "left-to-right": "ltr",
};

export const LANG_WORDS: Record<string, Lang> = {
  "فارسی": "fa",
  "fa": "fa",
  "persian": "fa",
  "english": "en",
  "en": "en",
  "انگلیسی": "en",
};

/** Default edge label when none is supplied. */
export const DEFAULT_EDGE_LABEL: Record<Lang, string> = { fa: "بعدی", en: "Next" };

/** Yes/No vocab used to validate question branches. */
export const YES_WORDS = new Set(["بله", "آره", "yes", "y", "true"]);
export const NO_WORDS = new Set(["نه", "خیر", "no", "n", "false"]);

/** Human label for a node type, per language (used in UI badges & docs). */
export const TYPE_LABEL: Record<NodeType, { fa: string; en: string }> = {
  start: { fa: "شروع", en: "Start" },
  end: { fa: "پایان", en: "End" },
  screen: { fa: "صفحه", en: "Screen" },
  action: { fa: "کار", en: "Action" },
  question: { fa: "سوال", en: "Question" },
  success: { fa: "موفق", en: "Success" },
  error: { fa: "خطا", en: "Error" },
  api: { fa: "API", en: "API" },
  database: { fa: "دیتابیس", en: "Database" },
  event: { fa: "رویداد", en: "Event" },
  wait: { fa: "انتظار", en: "Wait" },
  notification: { fa: "اعلان", en: "Notification" },
  payment: { fa: "پرداخت", en: "Payment" },
  external: { fa: "خارجی", en: "External" },
  note: { fa: "یادداشت", en: "Note" },
};

export const STATUS_LABEL: Record<NodeStatus, { fa: string; en: string }> = {
  draft: { fa: "پیش‌نویس", en: "Draft" },
  ready: { fa: "آماده", en: "Ready" },
  "in-progress": { fa: "در حال انجام", en: "In Progress" },
  blocked: { fa: "مسدود", en: "Blocked" },
  done: { fa: "انجام شده", en: "Done" },
  deprecated: { fa: "منسوخ", en: "Deprecated" },
};

export const PRIORITY_LABEL: Record<Priority, { fa: string; en: string }> = {
  low: { fa: "کم", en: "Low" },
  medium: { fa: "متوسط", en: "Medium" },
  high: { fa: "بالا", en: "High" },
  critical: { fa: "بحرانی", en: "Critical" },
};

/** Detect dominant language by counting Persian vs Latin letters. */
export function detectLanguage(text: string): { lang: Lang; mixed: boolean } {
  const fa = (text.match(/[\u0600-\u06FF]/g) || []).length;
  const en = (text.match(/[A-Za-z]/g) || []).length;
  const lang: Lang = fa >= en ? "fa" : "en";
  // "mixed" = both keyword families used meaningfully
  const mixed = fa > 8 && en > 8 && Math.min(fa, en) / Math.max(fa, en) > 0.25;
  return { lang, mixed };
}
