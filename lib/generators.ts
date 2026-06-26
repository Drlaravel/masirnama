/**
 * Generators — turn a parsed Flow into product artifacts:
 * a natural-language summary, suggested test cases, and extracted lists.
 * These are deterministic (no AI calls) so they run instantly and offline.
 */
import type { Flow, FlowNode, Lang } from "@/types/flow";

const byId = (flow: Flow) => new Map(flow.nodes.map((n) => [n.id, n]));

/** Order nodes roughly along the main path (BFS from start). */
export function mainPath(flow: Flow): FlowNode[] {
  const map = byId(flow);
  const start = flow.nodes.find((n) => n.type === "start") || flow.nodes[0];
  if (!start) return [];
  const adj = new Map<string, string[]>();
  flow.edges.filter((e) => !e.dangling).forEach((e) => {
    if (!adj.has(e.source)) adj.set(e.source, []);
    adj.get(e.source)!.push(e.target);
  });
  const seen = new Set<string>();
  const order: FlowNode[] = [];
  const queue = [start.id];
  while (queue.length) {
    const id = queue.shift()!;
    if (seen.has(id)) continue;
    seen.add(id);
    const n = map.get(id);
    if (n) order.push(n);
    (adj.get(id) || []).forEach((t) => queue.push(t));
  }
  // append any unreached nodes so nothing is lost
  flow.nodes.forEach((n) => !seen.has(n.id) && order.push(n));
  return order;
}

export function generateSummary(flow: Flow): string {
  const lang = flow.language;
  const path = mainPath(flow).filter((n) => n.type !== "note");
  if (!path.length) return lang === "fa" ? "هنوز مرحله‌ای تعریف نشده است." : "No steps defined yet.";

  const parts: string[] = [];
  const first = path[0];
  parts.push(
    lang === "fa" ? `این فلو با «${first.title}» شروع می‌شود.` : `This flow starts at "${first.title}".`,
  );
  for (const n of path.slice(1)) {
    if (n.type === "question") {
      const branches = flow.edges.filter((e) => e.source === n.id && !e.dangling);
      const labels = branches.map((b) => b.label).filter(Boolean).join(lang === "fa" ? " یا " : " / ");
      parts.push(
        lang === "fa"
          ? `سپس بررسی می‌شود: ${n.title} (${labels || "بدون شاخه"}).`
          : `Then it checks: ${n.title} (${labels || "no branches"}).`,
      );
    } else if (n.type === "success") {
      parts.push(lang === "fa" ? `در مسیر موفق، «${n.title}» رخ می‌دهد.` : `On success, "${n.title}" happens.`);
    } else if (n.type === "error") {
      parts.push(lang === "fa" ? `در صورت خطا، «${n.title}» نمایش داده می‌شود.` : `On error, "${n.title}" is shown.`);
    } else {
      parts.push(lang === "fa" ? `سپس «${n.title}».` : `Then "${n.title}".`);
    }
  }
  return parts.join(" ");
}

export function generateTestCases(flow: Flow): string[] {
  const lang = flow.language;
  const cases: string[] = [];
  const questions = flow.nodes.filter((n) => n.type === "question");

  // happy path
  const success = flow.nodes.find((n) => n.type === "success");
  if (success) {
    cases.push(
      lang === "fa"
        ? `کاربر مسیر اصلی را کامل طی می‌کند و به «${success.title}» می‌رسد.`
        : `User completes the main path and reaches "${success.title}".`,
    );
  }

  // one case per question branch
  for (const q of questions) {
    const branches = flow.edges.filter((e) => e.source === q.id && !e.dangling);
    for (const b of branches) {
      const target = flow.nodes.find((n) => n.id === b.target);
      cases.push(
        lang === "fa"
          ? `در «${q.title}»، حالت «${b.label || "?"}» انتخاب می‌شود و کاربر به «${target?.title ?? "?"}» هدایت می‌شود.`
          : `At "${q.title}", branch "${b.label || "?"}" is taken and the user goes to "${target?.title ?? "?"}".`,
      );
    }
  }

  // error / retry
  const error = flow.nodes.find((n) => n.type === "error");
  if (error) {
    cases.push(
      lang === "fa"
        ? `کاربر با خطای «${error.title}» مواجه می‌شود و پیام مناسب می‌بیند.`
        : `User hits the "${error.title}" error and sees a clear message.`,
    );
    const retry = flow.edges.find((e) => e.source === error.id && !e.dangling);
    if (retry) {
      const t = flow.nodes.find((n) => n.id === retry.target);
      cases.push(
        lang === "fa"
          ? `پس از خطا، کاربر دوباره تلاش می‌کند و به «${t?.title ?? "?"}» برمی‌گردد.`
          : `After the error, the user retries and returns to "${t?.title ?? "?"}".`,
      );
    }
  }

  // acceptance criteria become cases too
  flow.nodes.forEach((n) => {
    if (n.meta.acceptance) {
      cases.push(
        lang === "fa"
          ? `معیار پذیرش «${n.title}»: ${n.meta.acceptance}`
          : `Acceptance for "${n.title}": ${n.meta.acceptance}`,
      );
    }
  });

  return cases.length ? cases : [lang === "fa" ? "هنوز سناریوی قابل استخراجی وجود ندارد." : "No test cases to extract yet."];
}

export const extractScreens = (flow: Flow) => flow.nodes.filter((n) => n.type === "screen");
export const extractApis = (flow: Flow) =>
  flow.nodes.filter((n) => n.type === "api" || n.meta.api).map((n) => ({ title: n.title, endpoint: n.meta.api || "" }));
export const extractAcceptance = (flow: Flow) =>
  flow.nodes.filter((n) => n.meta.acceptance).map((n) => ({ title: n.title, acceptance: n.meta.acceptance! }));
export const extractOpenQuestions = (flow: Flow) =>
  flow.nodes.filter((n) => n.meta.openQuestion).map((n) => ({ title: n.title, q: n.meta.openQuestion! }));

/** Dead ends: non-terminal nodes with no outgoing edges. */
export function findDeadEnds(flow: Flow): FlowNode[] {
  const out = new Set(flow.edges.filter((e) => !e.dangling).map((e) => e.source));
  return flow.nodes.filter(
    (n) => !out.has(n.id) && !["end", "success", "error", "note"].includes(n.type),
  );
}

export const langGreeting = (lang: Lang) =>
  lang === "fa" ? "فلو را بنویس، مسیر را ببین." : "Write the flow, see the path.";
