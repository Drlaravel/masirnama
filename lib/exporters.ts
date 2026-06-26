/**
 * Exporters — JSON (structured), Markdown (docs), Mermaid (interop), share text.
 * PNG/SVG export of the canvas lives in FlowCanvas (needs the DOM viewport).
 */
import type { Flow } from "@/types/flow";
import { TYPE_LABEL } from "@/lib/language";
import {
  generateSummary,
  generateTestCases,
  extractApis,
  extractAcceptance,
  mainPath,
} from "@/lib/generators";

/** Structured JSON — the canonical machine-readable artifact. */
export function toJSON(flow: Flow): string {
  const payload = {
    metadata: {
      app: "MasirNama",
      version: 1,
      title: flow.title,
      language: flow.language,
      direction: flow.direction,
      exportedAt: new Date().toISOString(),
    },
    settings: flow.settings,
    nodes: flow.nodes.map((n) => ({
      id: n.id,
      title: n.title,
      type: n.type,
      groupId: n.groupId,
      roleId: n.roleId,
      meta: n.meta,
      sourceLine: n.sourceLine,
    })),
    edges: flow.edges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      label: e.label,
      kind: e.kind,
    })),
    groups: flow.groups,
    roles: flow.roles,
    validation: flow.validation,
    warnings: flow.validation.filter((v) => v.level === "warning"),
    generatedSummary: generateSummary(flow),
    generatedTestCases: generateTestCases(flow),
  };
  return JSON.stringify(payload, null, 2);
}

/** Markdown product document. */
export function toMarkdown(flow: Flow): string {
  const fa = flow.language === "fa";
  const L = (f: string, e: string) => (fa ? f : e);
  const lines: string[] = [];
  lines.push(`# ${flow.title}`, "");
  lines.push(`## ${L("خلاصه", "Summary")}`, generateSummary(flow), "");

  lines.push(`## ${L("مراحل", "Steps")}`);
  for (const n of mainPath(flow)) {
    const t = fa ? TYPE_LABEL[n.type].fa : TYPE_LABEL[n.type].en;
    lines.push(`- **${n.title}** _(${t})_${n.meta.description ? " — " + n.meta.description : ""}`);
  }
  lines.push("");

  lines.push(`## ${L("مسیر اصلی", "Main path")}`);
  const path = mainPath(flow).filter((n) => !["error", "note"].includes(n.type));
  lines.push(path.map((n) => n.title).join(" → "), "");

  const errors = flow.nodes.filter((n) => n.type === "error");
  if (errors.length) {
    lines.push(`## ${L("مسیرهای خطا", "Error paths")}`);
    errors.forEach((n) => lines.push(`- ${n.title}${n.meta.description ? ": " + n.meta.description : ""}`));
    lines.push("");
  }

  const apis = extractApis(flow);
  if (apis.length) {
    lines.push(`## ${L("APIها", "APIs")}`);
    apis.forEach((a) => lines.push(`- ${a.title}${a.endpoint ? " — `" + a.endpoint + "`" : ""}`));
    lines.push("");
  }

  const questions = flow.nodes.filter((n) => n.type === "question");
  if (questions.length) {
    lines.push(`## ${L("سوال‌ها / تصمیم‌ها", "Questions / Decisions")}`);
    questions.forEach((q) => {
      const branches = flow.edges.filter((e) => e.source === q.id && !e.dangling);
      lines.push(`- ${q.title}: ${branches.map((b) => `${b.label || "?"} → ${flow.nodes.find((n) => n.id === b.target)?.title ?? "?"}`).join(" | ")}`);
    });
    lines.push("");
  }

  const risks = flow.nodes.filter((n) => n.meta.risk);
  if (risks.length) {
    lines.push(`## ${L("ریسک‌ها", "Risks")}`);
    risks.forEach((n) => lines.push(`- ${n.title}: ${n.meta.risk}`));
    lines.push("");
  }

  const acc = extractAcceptance(flow);
  if (acc.length) {
    lines.push(`## ${L("معیارهای پذیرش", "Acceptance criteria")}`);
    acc.forEach((a) => lines.push(`- ${a.title}: ${a.acceptance}`));
    lines.push("");
  }

  lines.push(`## ${L("تست کیس‌های پیشنهادی", "Suggested test cases")}`);
  generateTestCases(flow).forEach((c, i) => lines.push(`${i + 1}. ${c}`));

  return lines.join("\n");
}

/** Mermaid flowchart export (interop with existing tooling). */
export function toMermaid(flow: Flow): string {
  const dir = flow.direction === "rtl" ? "RL" : "LR";
  const lines = [`flowchart ${dir}`];
  const shape = (n: Flow["nodes"][number]) => {
    const t = n.title.replace(/"/g, "'");
    switch (n.type) {
      case "start":
      case "end":
      case "success":
        return `${n.id}(["${t}"])`;
      case "question":
        return `${n.id}{"${t}"}`;
      case "database":
        return `${n.id}[("${t}")]`;
      case "error":
        return `${n.id}["${t}"]`;
      default:
        return `${n.id}["${t}"]`;
    }
  };
  flow.nodes.forEach((n) => lines.push(`  ${shape(n)}`));
  flow.edges
    .filter((e) => !e.dangling)
    .forEach((e) => {
      const lbl = e.label ? `|${e.label.replace(/"/g, "'")}|` : "";
      lines.push(`  ${e.source} -->${lbl} ${e.target}`);
    });
  return lines.join("\n");
}

/** Short text for Slack / Notion / Jira / Linear. */
export function toShareText(flow: Flow): string {
  const fa = flow.language === "fa";
  const head = `*${flow.title}*`;
  const summary = generateSummary(flow);
  const path = mainPath(flow)
    .filter((n) => !["note"].includes(n.type))
    .map((n) => n.title)
    .join(" → ");
  return [head, "", summary, "", (fa ? "مسیر: " : "Path: ") + path].join("\n");
}

/** Trigger a browser download for any text payload. */
export function download(filename: string, content: string, mime = "text/plain") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
