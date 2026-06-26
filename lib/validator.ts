/**
 * Validation engine — kept fully separate from the renderer.
 * Produces human, actionable messages (never "Syntax Error").
 */
import type { Flow, FlowNode, ValidationMessage, Lang } from "@/types/flow";
import { normKey, YES_WORDS, NO_WORDS } from "@/lib/language";

let seq = 0;
const m = (
  level: ValidationMessage["level"],
  message: string,
  opts: { line?: number; targetId?: string; suggestion?: string } = {},
): ValidationMessage => ({ id: `v${seq++}`, level, message, ...opts });

const T = (lang: Lang, fa: string, en: string) => (lang === "fa" ? fa : en);

export function validate(flow: Flow, parseMessages: ValidationMessage[], mixedLanguage: boolean): ValidationMessage[] {
  seq = 0;
  const lang = flow.language;
  const out: ValidationMessage[] = [...parseMessages];
  const nodes = flow.nodes;
  const edges = flow.edges.filter((e) => !e.dangling);

  const byId = new Map(nodes.map((n) => [n.id, n]));
  const inDeg = new Map<string, number>();
  const outDeg = new Map<string, number>();
  nodes.forEach((n) => {
    inDeg.set(n.id, 0);
    outDeg.set(n.id, 0);
  });
  edges.forEach((e) => {
    outDeg.set(e.source, (outDeg.get(e.source) || 0) + 1);
    inDeg.set(e.target, (inDeg.get(e.target) || 0) + 1);
  });

  // --- ERRORS ---
  // flow without a start
  if (!nodes.some((n) => n.type === "start")) {
    out.push(
      m("error", T(lang, "این فلو نقطه شروع ندارد.", "This flow has no start."), {
        suggestion: T(lang, "یک خط اضافه کنید: «شروع: شروع»", 'Add a line: "start: Start"'),
      }),
    );
  }
  // empty flow
  if (nodes.length === 0) {
    out.push(m("error", T(lang, "هیچ مرحله‌ای تعریف نشده است.", "No steps are defined.")));
  }

  // --- WARNINGS ---
  // flow without success/end
  if (nodes.length > 0 && !nodes.some((n) => n.type === "success" || n.type === "end")) {
    out.push(
      m("warning", T(lang, "این فلو مسیر «موفق» یا «پایان» مشخصی ندارد.", "This flow has no clear success or end."), {
        suggestion: T(lang, "یک مرحله «موفق: ...» یا «پایان: ...» اضافه کنید.", 'Add a "success: ..." or "end: ..." step.'),
      }),
    );
  }

  // mixed language
  if (mixedLanguage) {
    out.push(
      m("warning", T(lang, "به نظر می‌رسد فارسی و انگلیسی در این فلو ترکیب شده‌اند.", "Persian and English appear to be mixed in this flow."), {
        suggestion: T(lang, "بهتر است یک فلو را با یک زبان ثابت بنویسید.", "It's better to keep one flow in a single language."),
      }),
    );
  }

  // per-node checks
  for (const n of nodes) {
    n.warnings = []; // reset; renderer reads these for node badges

    const ins = inDeg.get(n.id) || 0;
    const outs = outDeg.get(n.id) || 0;

    // questions
    if (n.type === "question") {
      const outEdges = edges.filter((e) => e.source === n.id);
      if (outEdges.length < 2) {
        pushNode(out, n, m("warning", T(lang, `سوال «${n.title}» کمتر از دو خروجی دارد.`, `Question "${n.title}" has fewer than two outputs.`), {
          line: n.sourceLine,
          targetId: n.id,
          suggestion: T(lang, "برای هر تصمیم حداقل دو مسیر (بله/نه) تعریف کنید.", "Define at least two branches (Yes/No)."),
        }));
      }
      const hasYes = outEdges.some((e) => YES_WORDS.has(normKey(e.label)));
      const hasNo = outEdges.some((e) => NO_WORDS.has(normKey(e.label)));
      if (!(hasYes && hasNo)) {
        pushNode(out, n, m("warning", T(lang, `خروجی‌های سوال «${n.title}» برچسب بله/نه ندارند.`, `Branches of question "${n.title}" lack Yes/No labels.`), {
          line: n.sourceLine,
          targetId: n.id,
          suggestion: T(lang, "مثال: «… -- بله --> …» و «… -- نه --> …»", 'e.g. "… -- Yes --> …" and "… -- No --> …"'),
        }));
      }
    }

    // node without input (except start)
    if (n.type !== "start" && ins === 0) {
      pushNode(out, n, m("warning", T(lang, `مرحله «${n.title}» هیچ ورودی ندارد.`, `Step "${n.title}" has no incoming connection.`), {
        line: n.sourceLine,
        targetId: n.id,
      }));
    }
    // node without output (except terminal)
    if (n.type !== "end" && n.type !== "success" && n.type !== "error" && n.type !== "note" && outs === 0) {
      pushNode(out, n, m("warning", T(lang, `مرحله «${n.title}» هیچ خروجی ندارد.`, `Step "${n.title}" has no outgoing connection.`), {
        line: n.sourceLine,
        targetId: n.id,
      }));
    }
    // orphan
    if (ins === 0 && outs === 0 && n.type !== "note") {
      pushNode(out, n, m("warning", T(lang, `مرحله «${n.title}» به هیچ‌جا متصل نیست.`, `Step "${n.title}" is not connected to anything.`), {
        line: n.sourceLine,
        targetId: n.id,
      }));
    }
    // api without endpoint
    if (n.type === "api" && !n.meta.api && !n.meta.url) {
      pushNode(out, n, m("warning", T(lang, `مرحله API «${n.title}» endpoint ندارد.`, `API step "${n.title}" has no endpoint.`), {
        line: n.sourceLine,
        targetId: n.id,
        suggestion: T(lang, "مثلاً: «API: POST /auth/send-otp»", 'e.g. "api: POST /auth/send-otp"'),
      }));
    }
    // screen without primary action
    if (n.type === "screen" && !n.meta.action) {
      pushNode(out, n, m("warning", T(lang, `صفحه «${n.title}» اکشن اصلی ندارد.`, `Screen "${n.title}" has no primary action.`), {
        line: n.sourceLine,
        targetId: n.id,
      }));
    }
    // payment without both success and failure paths
    if (n.type === "payment") {
      const reachIds = reachableIds(n.id, edges);
      const reaches = new Set<string>();
      reachIds.forEach((id) => {
        const t = byId.get(id)?.type;
        if (t) reaches.add(t);
      });
      if (!reaches.has("success") || !reaches.has("error")) {
        pushNode(out, n, m("warning", T(lang, `پرداخت «${n.title}» مسیر موفق و ناموفق کامل ندارد.`, `Payment "${n.title}" lacks both success and failure paths.`), {
          line: n.sourceLine,
          targetId: n.id,
          suggestion: T(lang, "برای پرداخت هم مسیر موفق و هم مسیر خطا تعریف کنید.", "Define both a success and a failure path for payments."),
        }));
      }
    }
  }

  // large flow without grouping
  if (nodes.length > 14 && flow.groups.length === 0 && flow.roles.length === 0) {
    out.push(
      m("info", T(lang, "این فلو بزرگ است؛ گروه‌بندی خوانایی را زیاد می‌کند.", "This flow is large; grouping improves readability."), {
        suggestion: T(lang, "از «گروه: ...» یا «نقش: ...» استفاده کنید.", 'Use "group: ..." or "role: ...".'),
      }),
    );
  }

  // any error path defined at all?
  if (nodes.length > 2 && !nodes.some((n) => n.type === "error")) {
    out.push(m("info", T(lang, "مسیر خطا تعریف نشده است.", "No error path is defined."), {
      suggestion: T(lang, "برای پوشش حالت‌های خطا یک مرحله «خطا: ...» اضافه کنید.", 'Add an "error: ..." step to cover failure cases.'),
    }));
  }

  return out;
}

function pushNode(out: ValidationMessage[], n: FlowNode, msg: ValidationMessage) {
  out.push(msg);
  n.warnings.push(msg.message);
}

/** BFS reachable node ids from a starting node. */
function reachableIds(startId: string, edges: Flow["edges"]): Set<string> {
  const adj = new Map<string, string[]>();
  edges.forEach((e) => {
    if (!adj.has(e.source)) adj.set(e.source, []);
    adj.get(e.source)!.push(e.target);
  });
  const seen = new Set<string>();
  const stack = [...(adj.get(startId) || [])];
  while (stack.length) {
    const id = stack.pop()!;
    if (seen.has(id)) continue;
    seen.add(id);
    (adj.get(id) || []).forEach((t) => stack.push(t));
  }
  return seen;
}
