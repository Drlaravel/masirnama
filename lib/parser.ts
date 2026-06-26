/**
 * MasirNama DSL parser.
 *
 * Contract:
 *  - reads the DSL line by line
 *  - flow title from a line starting with '#'
 *  - nodes from `type: Title`
 *  - metadata from `field: value` lines (attached to the current node/settings)
 *  - edges from `A -> B` / chains `A -> B -> C` / labeled `A -- label --> B`
 *  - groups (`group:`) and roles (`role:`) create structural context
 *  - preserves 1-based source line numbers
 *  - NEVER throws on malformed input; collects diagnostics instead
 *
 * Classification is keyword-driven (the spec's examples are flat, not indented),
 * with small heuristics for the few words that are both a node type and a field
 * (api / event / note). See README "Parser heuristics".
 */
import type {
  Flow,
  FlowNode,
  FlowEdge,
  FlowGroup,
  FlowRole,
  NodeMeta,
  ParseResult,
  ValidationMessage,
  EdgeKind,
  Lang,
} from "@/types/flow";
import {
  NODE_TYPE_WORDS,
  STRUCT_WORDS,
  FIELD_WORDS,
  SETTINGS_WORDS,
  STATUS_WORDS,
  PRIORITY_WORDS,
  DIRECTION_WORDS,
  LANG_WORDS,
  normKey,
  detectLanguage,
  YES_WORDS,
  NO_WORDS,
  DEFAULT_EDGE_LABEL,
} from "@/lib/language";
import { uniqueSlug, slugify } from "@/lib/slugify";

let msgSeq = 0;
const msg = (
  level: ValidationMessage["level"],
  message: string,
  line?: number,
  suggestion?: string,
  targetId?: string,
): ValidationMessage => ({
  id: `m${msgSeq++}`,
  level,
  message,
  line,
  suggestion,
  targetId,
});

/** Split a `key: value` line. Returns null when there is no colon. */
function splitKV(line: string): { key: string; value: string } | null {
  const idx = line.indexOf(":");
  if (idx === -1) return null;
  return { key: line.slice(0, idx).trim(), value: line.slice(idx + 1).trim() };
}

/** Tokenise an edge line into segments + the labels between them. */
function parseEdgeLine(line: string): { titles: string[]; labels: (string | null)[] } {
  const titles: string[] = [];
  const labels: (string | null)[] = [];
  // matches `-- label -->`, bare `-->`, or `->`
  const re = /\s*(?:--\s*([^\n]*?)\s*-->|-->|->)\s*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(line)) !== null) {
    titles.push(line.slice(last, m.index).trim());
    labels.push(m[1] !== undefined ? m[1].trim() : null);
    last = re.lastIndex;
  }
  titles.push(line.slice(last).trim());
  return { titles, labels };
}

function looksLikeEndpoint(v: string): boolean {
  return /^(GET|POST|PUT|DELETE|PATCH|HEAD|OPTIONS)\b/i.test(v) || v.includes("/");
}

function edgeKindFromLabel(label: string): EdgeKind {
  const l = normKey(label);
  if (NO_WORDS.has(l) || ["خطا", "ناموفق", "error", "fail", "failed"].includes(l)) return "error";
  if (YES_WORDS.has(l) || ["موفق", "success"].includes(l)) return "success";
  if (["بازگشت", "تلاش دوباره", "back", "retry"].includes(l)) return "back";
  return "default";
}

export function parse(source: string, fallbackLang?: Lang): ParseResult {
  msgSeq = 0;
  const messages: ValidationMessage[] = [];
  const { lang: detected, mixed } = detectLanguage(source);
  const lang: Lang = fallbackLang ?? detected;

  const nodes: FlowNode[] = [];
  const edges: FlowEdge[] = [];
  const groups: FlowGroup[] = [];
  const roles: FlowRole[] = [];
  const settings: Flow["settings"] = {};

  const idsSeen = new Set<string>();
  const titleToId = new Map<string, string>(); // normalised title -> id
  const titleCount = new Map<string, number>();

  // parsing context
  let flowTitle = lang === "fa" ? "فلوی بدون عنوان" : "Untitled Flow";
  let titleSet = false;
  let currentNode: FlowNode | null = null;
  let currentGroup: FlowGroup | null = null;
  let currentRole: FlowRole | null = null;
  let inSettings = false;

  const lines = source.replace(/\r\n?/g, "\n").split("\n");

  const registerNode = (type: FlowNode["type"], title: string, lineNo: number): FlowNode => {
    const normTitle = normKey(title);
    titleCount.set(normTitle, (titleCount.get(normTitle) || 0) + 1);
    const id = uniqueSlug(title, idsSeen);
    if (!titleToId.has(normTitle)) titleToId.set(normTitle, id);
    const node: FlowNode = {
      id,
      title: title || (lang === "fa" ? "بدون عنوان" : "Untitled"),
      type,
      meta: {},
      groupId: currentGroup?.id,
      roleId: currentRole?.id,
      position: { x: 0, y: 0 },
      sourceLine: lineNo,
      warnings: [],
    };
    nodes.push(node);
    return node;
  };

  const setMeta = (node: FlowNode, field: keyof NodeMeta | "extra", rawKey: string, value: string) => {
    if (field === "status") {
      const s = STATUS_WORDS[normKey(value)];
      node.meta.status = s ?? node.meta.status;
      if (!s) messages.push(msg("warning", labelInvalid("status", value, lang), node.sourceLine));
    } else if (field === "priority") {
      const p = PRIORITY_WORDS[normKey(value)];
      node.meta.priority = p ?? node.meta.priority;
      if (!p) messages.push(msg("warning", labelInvalid("priority", value, lang), node.sourceLine));
    } else if (field === "extra") {
      node.meta.extra = node.meta.extra || {};
      node.meta.extra[rawKey] = value;
    } else {
      (node.meta as Record<string, string>)[field] = value;
    }
  };

  lines.forEach((raw, i) => {
    const lineNo = i + 1;
    const line = raw.trim();
    if (!line) return;

    // flow title
    if (line.startsWith("#")) {
      const t = line.replace(/^#+/, "").trim();
      if (!titleSet && t) {
        flowTitle = t;
        titleSet = true;
      }
      return;
    }

    // comment
    if (line.startsWith("//")) return;

    // edge / chain line
    if (line.includes("->")) {
      const { titles, labels } = parseEdgeLine(line);
      for (let k = 0; k < titles.length - 1; k++) {
        const from = titles[k];
        const to = titles[k + 1];
        if (!from || !to) continue;
        const label = labels[k] ?? "";
        edges.push({
          id: `e${edges.length}`,
          source: slugify(from), // resolved against real ids after parse
          target: slugify(to),
          label,
          kind: edgeKindFromLabel(label),
          sourceLine: lineNo,
          // store original titles on a side channel via dangling-resolution below
        } as FlowEdge);
        // stash raw titles for resolution
        (edges[edges.length - 1] as unknown as { _from: string; _to: string })._from = from;
        (edges[edges.length - 1] as unknown as { _from: string; _to: string })._to = to;
      }
      return;
    }

    const kv = splitKV(line);
    if (!kv) {
      messages.push(
        msg(
          "warning",
          lang === "fa"
            ? `خط ${lineNo} قابل تشخیص نیست. یک مرحله با الگوی «نوع: عنوان» یا اتصال با «->» بنویسید.`
            : `Line ${lineNo} could not be understood. Use "type: Title" for a step or "->" for a connection.`,
          lineNo,
        ),
      );
      return;
    }

    const keyNorm = normKey(kv.key);
    const value = kv.value;

    // structural keywords
    const struct = STRUCT_WORDS[keyNorm];
    if (struct === "settings") {
      inSettings = true;
      currentNode = null;
      currentGroup = null;
      currentRole = null;
      return;
    }
    if (struct === "group") {
      currentGroup = { id: `g${groups.length}-${slugify(value)}`, title: value };
      groups.push(currentGroup);
      currentNode = null;
      inSettings = false;
      if (!value) messages.push(msg("error", lang === "fa" ? `خط ${lineNo}: گروه بدون نام است.` : `Line ${lineNo}: group has no name.`, lineNo));
      return;
    }
    if (struct === "role") {
      currentRole = { id: `r${roles.length}-${slugify(value)}`, title: value };
      roles.push(currentRole);
      currentNode = null;
      inSettings = false;
      if (!value) messages.push(msg("error", lang === "fa" ? `خط ${lineNo}: نقش بدون نام است.` : `Line ${lineNo}: role has no name.`, lineNo));
      return;
    }

    // node type?
    const type = NODE_TYPE_WORDS[keyNorm];
    const isAmbiguous = type && (keyNorm === "api" || keyNorm === "event" || keyNorm === "رویداد" || keyNorm === "note" || keyNorm === "یادداشت");

    if (type && !isAmbiguous) {
      currentNode = registerNode(type, value, lineNo);
      inSettings = false;
      return;
    }

    if (type && isAmbiguous) {
      // api: treat as field when it looks like an endpoint and a node is open
      if (keyNorm === "api" && currentNode && looksLikeEndpoint(value)) {
        setMeta(currentNode, "api", kv.key, value);
        return;
      }
      // event / note: field when a node is open, else a standalone node
      if ((keyNorm === "event" || keyNorm === "رویداد") && currentNode) {
        setMeta(currentNode, "event", kv.key, value);
        return;
      }
      if ((keyNorm === "note" || keyNorm === "یادداشت") && currentNode) {
        setMeta(currentNode, "note", kv.key, value);
        return;
      }
      currentNode = registerNode(type, value, lineNo);
      inSettings = false;
      return;
    }

    // settings context
    if (inSettings && !currentNode) {
      const sk = SETTINGS_WORDS[keyNorm];
      if (sk === "language") settings.language = LANG_WORDS[normKey(value)] ?? settings.language;
      else if (sk === "direction") settings.direction = DIRECTION_WORDS[normKey(value)] ?? settings.direction;
      else if (sk === "status") settings.status = STATUS_WORDS[normKey(value)] ?? settings.status;
      else if (sk === "owner") settings.owner = value;
      else if (sk === "title") settings.title = value;
      else
        messages.push(
          msg(
            "warning",
            lang === "fa" ? `خط ${lineNo}: تنظیم ناشناخته «${kv.key}».` : `Line ${lineNo}: unknown setting "${kv.key}".`,
            lineNo,
          ),
        );
      return;
    }

    // field metadata on the current node
    const field = FIELD_WORDS[keyNorm];
    if (currentNode) {
      if (field) {
        setMeta(currentNode, field, kv.key, value);
      } else {
        // unknown key -> preserved as extra + a soft warning (non-fatal)
        setMeta(currentNode, "extra", kv.key, value);
        messages.push(
          msg(
            "warning",
            lang === "fa"
              ? `خط ${lineNo}: فیلد ناشناخته «${kv.key}» ذخیره شد ولی شناخته‌شده نیست.`
              : `Line ${lineNo}: unknown field "${kv.key}" was kept but is not recognised.`,
            lineNo,
          ),
        );
      }
      return;
    }

    // no target for this metadata
    messages.push(
      msg(
        "error",
        lang === "fa"
          ? `خط ${lineNo}: «${kv.key}» پیش از تعریف هیچ مرحله‌ای آمده است.`
          : `Line ${lineNo}: "${kv.key}" appears before any step is defined.`,
        lineNo,
        lang === "fa" ? "ابتدا یک مرحله مثل «صفحه: ...» تعریف کنید." : 'Define a step first, e.g. "screen: ...".',
      ),
    );
  });

  // ---- resolve edge endpoints against real node ids ----
  for (const e of edges) {
    const ee = e as unknown as { _from: string; _to: string };
    const srcId = titleToId.get(normKey(ee._from));
    const tgtId = titleToId.get(normKey(ee._to));
    if (srcId) e.source = srcId;
    else {
      e.dangling = true;
      messages.push(
        msg(
          "error",
          lang === "fa"
            ? `در خط ${e.sourceLine}، اتصال از «${ee._from}» وجود دارد اما چنین مرحله‌ای تعریف نشده است.`
            : `Line ${e.sourceLine}: connection from "${ee._from}" but no such step is defined.`,
          e.sourceLine,
          lang === "fa" ? `این خط را اضافه کنید: «صفحه: ${ee._from}»` : `Add this line: "screen: ${ee._from}"`,
        ),
      );
    }
    if (tgtId) e.target = tgtId;
    else {
      e.dangling = true;
      messages.push(
        msg(
          "error",
          lang === "fa"
            ? `در خط ${e.sourceLine}، اتصال به «${ee._to}» وجود دارد اما چنین مرحله‌ای تعریف نشده است.`
            : `Line ${e.sourceLine}: connection to "${ee._to}" but no such step is defined.`,
          e.sourceLine,
          lang === "fa" ? `این خط را اضافه کنید: «صفحه: ${ee._to}»` : `Add this line: "screen: ${ee._to}"`,
        ),
      );
    }
    delete (e as unknown as { _from?: string })._from;
    delete (e as unknown as { _to?: string })._to;
  }

  // ---- duplicate-title diagnostics ----
  titleCount.forEach((count, t) => {
    if (count > 1) {
      messages.push(
        msg(
          "error",
          lang === "fa"
            ? `عنوان «${t}» ${count} بار تکرار شده است؛ شناسه‌ها به‌صورت خودکار یکتا شدند.`
            : `Title "${t}" is repeated ${count} times; ids were made unique automatically.`,
          undefined,
          lang === "fa" ? "عنوان مراحل را یکتا کنید تا اتصال‌ها درست به آن‌ها وصل شوند." : "Make step titles unique so connections resolve correctly.",
        ),
      );
    }
  });

  const finalLang: Lang = settings.language ?? lang;
  const finalDir = settings.direction ?? (finalLang === "fa" ? "rtl" : "ltr");

  // default label for unlabeled, non-semantic edges (spec: بعدی / Next)
  for (const e of edges) {
    if (!e.label && e.kind === "default") e.label = DEFAULT_EDGE_LABEL[finalLang];
  }

  const flow: Flow = {
    id: "flow-1",
    title: settings.title || flowTitle,
    language: finalLang,
    direction: finalDir,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    nodes,
    edges,
    groups,
    roles,
    settings,
    validation: [],
  };

  return { flow, messages, detectedLanguage: detected, mixedLanguage: mixed };
}

function labelInvalid(kind: "status" | "priority", value: string, lang: Lang): string {
  if (lang === "fa")
    return kind === "status"
      ? `مقدار وضعیت «${value}» معتبر نیست.`
      : `مقدار اولویت «${value}» معتبر نیست.`;
  return kind === "status" ? `Invalid status value "${value}".` : `Invalid priority value "${value}".`;
}
