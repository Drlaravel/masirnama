"use client";

import { useMemo, useState } from "react";
import {
  BookOpen, ShieldCheck, Info, FileText, FlaskConical, Download, NotebookPen,
  AlertTriangle, AlertCircle, Lightbulb, ArrowRight, ArrowLeft,
} from "lucide-react";
import { useFlowStore } from "@/store/flowStore";
import { STR, t } from "@/components/ui";
import { DOCS } from "@/lib/docs";
import { TYPE_LABEL, STATUS_LABEL, PRIORITY_LABEL } from "@/lib/language";
import {
  generateSummary, generateTestCases, extractApis, extractScreens,
  extractAcceptance, extractOpenQuestions, findDeadEnds,
} from "@/lib/generators";
import { toJSON, toMarkdown, toMermaid, toShareText, download } from "@/lib/exporters";
import type { ValidationMessage, FlowNode as TFlowNode, Flow } from "@/types/flow";

type Tab = keyof typeof STR.tabs;

const TAB_ICON: Record<Tab, React.ComponentType<{ size?: number }>> = {
  docs: BookOpen, validation: ShieldCheck, node: Info, summary: FileText,
  tests: FlaskConical, exports: Download, notes: NotebookPen,
};

export default function InspectorPanel() {
  const flow = useFlowStore((s) => s.flow);
  const messages = useFlowStore((s) => s.messages);
  const lang = useFlowStore((s) => s.uiLanguage);
  const selectedId = useFlowStore((s) => s.selectedNodeId);
  const [tab, setTab] = useState<Tab>("docs");
  const [notes, setNotes] = useState("");

  const selected = useMemo(
    () => flow?.nodes.find((n) => n.id === selectedId) ?? null,
    [flow, selectedId],
  );

  // auto-jump to the Step tab when a node is selected
  const effectiveTab: Tab = selected && tab === "docs" ? "node" : tab;

  const errorCount = messages.filter((m) => m.level === "error").length;
  const warnCount = messages.filter((m) => m.level === "warning").length;

  return (
    <div className="h-full flex flex-col panel border-y-0 border-e-0">
      {/* tab bar */}
      <div className="flex items-center gap-0.5 px-1.5 h-11 border-b hairline overflow-x-auto shrink-0">
        {(Object.keys(STR.tabs) as Tab[]).map((k) => {
          const Icon = TAB_ICON[k];
          const isActive = effectiveTab === k;
          const badge = k === "validation" && (errorCount + warnCount) > 0;
          return (
            <button
              key={k}
              onClick={() => setTab(k)}
              className={`relative inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-[12px] font-medium transition whitespace-nowrap ${
                isActive ? "bg-brand-weak text-brand" : "text-muted hover:text-ink"
              }`}
            >
              <Icon size={14} />
              {STR.tabs[k][lang]}
              {badge && <span className="ms-0.5 grid place-items-center min-w-4 h-4 px-1 rounded-full bg-red-500 text-white text-[9px]">{errorCount + warnCount}</span>}
            </button>
          );
        })}
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {effectiveTab === "docs" && <DocsTab lang={lang} />}
        {effectiveTab === "validation" && <ValidationTab lang={lang} messages={messages} />}
        {effectiveTab === "node" && <NodeTab lang={lang} node={selected} flow={flow} />}
        {effectiveTab === "summary" && <SummaryTab lang={lang} />}
        {effectiveTab === "tests" && <TestsTab lang={lang} />}
        {effectiveTab === "exports" && <ExportsTab lang={lang} />}
        {effectiveTab === "notes" && (
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={lang === "fa" ? "یادداشت تیم برای این فلو…" : "Team notes for this flow…"}
            className="w-full h-full min-h-[200px] resize-none bg-transparent text-[13px] text-ink placeholder:text-faint outline-none leading-relaxed"
          />
        )}
      </div>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <div className="text-[11px] font-bold uppercase tracking-wide text-faint mb-2">{children}</div>;
}

function DocsTab({ lang }: { lang: "fa" | "en" }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="space-y-2">
      {DOCS.map((d, i) => (
        <div key={i} className="rounded-lg border hairline overflow-hidden">
          <button
            onClick={() => setOpen(open === i ? null : i)}
            className="w-full text-start px-3 py-2.5 text-[13px] font-semibold text-ink hover:bg-brand-weak/50 transition"
          >
            {d.q[lang]}
          </button>
          {open === i && (
            <div className="px-3 pb-3 text-[12.5px] text-muted leading-relaxed animate-pop">{d.a[lang]}</div>
          )}
        </div>
      ))}
    </div>
  );
}

function levelIcon(level: ValidationMessage["level"]) {
  if (level === "error") return <AlertCircle size={15} className="text-red-500 shrink-0 mt-0.5" />;
  if (level === "warning") return <AlertTriangle size={15} className="text-amber-500 shrink-0 mt-0.5" />;
  return <Lightbulb size={15} className="text-sky-500 shrink-0 mt-0.5" />;
}

function ValidationTab({ lang, messages }: { lang: "fa" | "en"; messages: ValidationMessage[] }) {
  const selectNode = useFlowStore((s) => s.selectNode);
  if (!messages.length) {
    return (
      <div className="flex flex-col items-center justify-center text-center py-10 text-muted">
        <ShieldCheck size={28} className="text-emerald-500 mb-2" />
        <div className="text-[13px]">{lang === "fa" ? "هیچ خطا یا هشداری نیست. فلو تمیز است!" : "No errors or warnings. The flow is clean!"}</div>
      </div>
    );
  }
  return (
    <div className="space-y-2">
      {messages.map((m) => (
        <button
          key={m.id}
          onClick={() => m.targetId && selectNode(m.targetId)}
          className="w-full text-start flex gap-2.5 rounded-lg border hairline p-2.5 hover:bg-brand-weak/40 transition"
        >
          {levelIcon(m.level)}
          <div className="min-w-0">
            <div className="text-[12.5px] text-ink leading-relaxed">
              {m.line ? <span className="text-faint">{lang === "fa" ? `خط ${m.line}: ` : `Line ${m.line}: `}</span> : null}
              {m.message}
            </div>
            {m.suggestion && (
              <div className="text-[11.5px] text-emerald-600 dark:text-emerald-400 mt-1 leading-relaxed">
                {lang === "fa" ? "پیشنهاد: " : "Suggestion: "}{m.suggestion}
              </div>
            )}
          </div>
        </button>
      ))}
    </div>
  );
}

function Field({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <div className="py-2 border-b hairline last:border-0">
      <div className="text-[10.5px] font-semibold uppercase tracking-wide text-faint mb-0.5">{label}</div>
      <div className="text-[13px] text-ink leading-relaxed break-words">{value}</div>
    </div>
  );
}

function NodeTab({ lang, node, flow }: { lang: "fa" | "en"; node: TFlowNode | null; flow: Flow | null }) {
  if (!node || !flow) {
    return (
      <div className="text-center py-10 text-muted text-[13px]">
        {lang === "fa" ? "روی یک مرحله در نمودار کلیک کنید تا جزئیاتش را ببینید." : "Click a step in the diagram to see its details."}
      </div>
    );
  }
  const incoming = flow.edges.filter((e) => e.target === node.id && !e.dangling);
  const outgoing = flow.edges.filter((e) => e.source === node.id && !e.dangling);
  const nameOf = (id: string) => flow.nodes.find((n) => n.id === id)?.title ?? id;
  const L = (fa: string, en: string) => (lang === "fa" ? fa : en);
  const Arrow = lang === "fa" ? ArrowLeft : ArrowRight;

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-[10px] font-bold uppercase px-2 py-1 rounded-full" style={{ background: `color-mix(in srgb, var(--t-${node.type}) 16%, transparent)`, color: `var(--t-${node.type})` }}>
          {lang === "fa" ? TYPE_LABEL[node.type].fa : TYPE_LABEL[node.type].en}
        </span>
        <h3 className="text-[15px] font-bold text-ink">{node.title}</h3>
      </div>

      <Field label={L("توضیح", "Description")} value={node.meta.description} />
      <Field label={L("اکشن", "Action")} value={node.meta.action} />
      <Field label={L("مالک", "Owner")} value={node.meta.owner} />
      <Field label={L("وضعیت", "Status")} value={node.meta.status ? (lang === "fa" ? STATUS_LABEL[node.meta.status].fa : STATUS_LABEL[node.meta.status].en) : undefined} />
      <Field label={L("اولویت", "Priority")} value={node.meta.priority ? (lang === "fa" ? PRIORITY_LABEL[node.meta.priority].fa : PRIORITY_LABEL[node.meta.priority].en) : undefined} />
      <Field label="API" value={node.meta.api} />
      <Field label={L("رویداد", "Event")} value={node.meta.event} />
      <Field label={L("داده", "Data")} value={node.meta.data} />
      <Field label={L("شرط", "Condition")} value={node.meta.condition} />
      <Field label={L("معیار پذیرش", "Acceptance")} value={node.meta.acceptance} />
      <Field label={L("ریسک", "Risk")} value={node.meta.risk} />
      <Field label={L("لینک", "URL")} value={node.meta.url} />
      <Field label={L("نتیجه", "Result")} value={node.meta.result} />
      <Field label={L("یادداشت", "Note")} value={node.meta.note} />

      <div className="pt-3">
        <SectionTitle>{L("ورودی‌ها", "Inputs")} ({incoming.length})</SectionTitle>
        {incoming.length ? incoming.map((e) => (
          <div key={e.id} className="flex items-center gap-1.5 text-[12.5px] text-muted py-0.5">
            <Arrow size={13} className="text-faint" /> {nameOf(e.source)} {e.label && <span className="text-faint">({e.label})</span>}
          </div>
        )) : <div className="text-[12px] text-faint">{L("بدون ورودی", "No inputs")}</div>}
      </div>

      <div className="pt-2">
        <SectionTitle>{L("خروجی‌ها", "Outputs")} ({outgoing.length})</SectionTitle>
        {outgoing.length ? outgoing.map((e) => (
          <div key={e.id} className="flex items-center gap-1.5 text-[12.5px] text-muted py-0.5">
            <Arrow size={13} className="text-faint" /> {nameOf(e.target)} {e.label && <span className="text-faint">({e.label})</span>}
          </div>
        )) : <div className="text-[12px] text-faint">{L("بدون خروجی", "No outputs")}</div>}
      </div>

      {node.warnings.length > 0 && (
        <div className="pt-3">
          <SectionTitle>{L("هشدارهای این مرحله", "Warnings for this step")}</SectionTitle>
          {node.warnings.map((w, i) => (
            <div key={i} className="flex gap-2 text-[12px] text-amber-600 dark:text-amber-400 py-0.5">
              <AlertTriangle size={13} className="shrink-0 mt-0.5" /> {w}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function SummaryTab({ lang }: { lang: "fa" | "en" }) {
  const flow = useFlowStore((s) => s.flow);
  if (!flow) return null;
  const apis = extractApis(flow);
  const screens = extractScreens(flow);
  const open = extractOpenQuestions(flow);
  const dead = findDeadEnds(flow);
  const L = (fa: string, en: string) => (lang === "fa" ? fa : en);
  return (
    <div className="space-y-4">
      <div>
        <SectionTitle>{L("خلاصه فلو", "Flow summary")}</SectionTitle>
        <p className="text-[13px] text-ink leading-relaxed">{generateSummary(flow)}</p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Stat label={L("مراحل", "Steps")} value={flow.nodes.length} />
        <Stat label={L("اتصال‌ها", "Connections")} value={flow.edges.filter((e) => !e.dangling).length} />
        <Stat label={L("صفحه‌ها", "Screens")} value={screens.length} />
        <Stat label="APIs" value={apis.length} />
      </div>
      {dead.length > 0 && (
        <div>
          <SectionTitle>{L("بن‌بست‌ها", "Dead ends")}</SectionTitle>
          {dead.map((n) => <div key={n.id} className="text-[12.5px] text-amber-600 dark:text-amber-400 py-0.5">• {n.title}</div>)}
        </div>
      )}
      {open.length > 0 && (
        <div>
          <SectionTitle>{L("سوال‌های باز", "Open questions")}</SectionTitle>
          {open.map((q, i) => <div key={i} className="text-[12.5px] text-muted py-0.5">• {q.title}: {q.q}</div>)}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border hairline p-3">
      <div className="text-[22px] font-bold text-ink leading-none">{value}</div>
      <div className="text-[11px] text-faint mt-1">{label}</div>
    </div>
  );
}

function TestsTab({ lang }: { lang: "fa" | "en" }) {
  const flow = useFlowStore((s) => s.flow);
  if (!flow) return null;
  const cases = generateTestCases(flow);
  return (
    <ol className="space-y-2 list-none">
      {cases.map((c, i) => (
        <li key={i} className="flex gap-2.5 rounded-lg border hairline p-2.5">
          <span className="grid place-items-center w-5 h-5 rounded-full bg-brand-weak text-brand text-[11px] font-bold shrink-0">{i + 1}</span>
          <span className="text-[12.5px] text-ink leading-relaxed">{c}</span>
        </li>
      ))}
    </ol>
  );
}

function ExportsTab({ lang }: { lang: "fa" | "en" }) {
  const flow = useFlowStore((s) => s.flow);
  if (!flow) return null;
  const L = (fa: string, en: string) => (lang === "fa" ? fa : en);
  const Row = ({ title, desc, onClick }: { title: string; desc: string; onClick: () => void }) => (
    <button onClick={onClick} className="w-full text-start rounded-lg border hairline p-3 hover:bg-brand-weak/40 transition">
      <div className="text-[13px] font-semibold text-ink">{title}</div>
      <div className="text-[11.5px] text-muted mt-0.5">{desc}</div>
    </button>
  );
  return (
    <div className="space-y-2">
      <Row title="JSON" desc={L("داده ساختاریافته برای توسعه و ابزارها", "Structured data for dev & tooling")} onClick={() => download("masirnama.json", toJSON(flow), "application/json")} />
      <Row title="Markdown" desc={L("مستند محصول کامل", "Full product document")} onClick={() => download("masirnama.md", toMarkdown(flow), "text/markdown")} />
      <Row title="Mermaid" desc={L("سازگار با ابزارهای موجود", "Interop with existing tools")} onClick={() => download("masirnama.mmd", toMermaid(flow), "text/plain")} />
      <Row title={L("متن اشتراکی", "Share text")} desc={L("برای Slack، Notion، Jira، Linear", "For Slack, Notion, Jira, Linear")} onClick={() => navigator.clipboard?.writeText(toShareText(flow))} />
    </div>
  );
}
