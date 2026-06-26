"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PanelLeftClose, PanelRightClose, Filter, X, Zap, BookOpen } from "lucide-react";
import { useFlowStore } from "@/store/flowStore";
import Toolbar from "@/components/Toolbar";
import EditorPanel from "@/components/EditorPanel";
import FlowCanvas from "@/components/FlowCanvas";
import InspectorPanel from "@/components/InspectorPanel";
import ExamplesPanel from "@/components/ExamplesPanel";
import CommandPalette from "@/components/CommandPalette";
import { DEFAULT_EXAMPLE_DSL } from "@/lib/examples";

export default function Page() {
  const render = useFlowStore((s) => s.render);
  const theme = useFlowStore((s) => s.theme);
  const flow = useFlowStore((s) => s.flow);
  const lang = useFlowStore((s) => s.uiLanguage);
  const source = useFlowStore((s) => s.source);
  const filters = useFlowStore((s) => s.filters);
  const setFilters = useFlowStore((s) => s.setFilters);
  const newFlow = useFlowStore((s) => s.newFlow);

  const [examplesOpen, setExamplesOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [editorW, setEditorW] = useState(380);
  const [inspectorW, setInspectorW] = useState(360);
  const [editorOpen, setEditorOpen] = useState(true);
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [showHints, setShowHints] = useState(false);
  const mounted = useRef(false);

  // initial compile (after hydration so persisted source is in)
  useEffect(() => {
    if (mounted.current) return;
    mounted.current = true;
    render();
    // first-run hint if still on the default example
    if (source.trim() === DEFAULT_EXAMPLE_DSL.trim()) setShowHints(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // apply theme
  useEffect(() => {
    const apply = () => {
      const dark = theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
      document.documentElement.classList.toggle("dark", dark);
    };
    apply();
    if (theme === "system") {
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      mq.addEventListener("change", apply);
      return () => mq.removeEventListener("change", apply);
    }
  }, [theme]);

  // apply direction + lang to <html>
  useEffect(() => {
    const dir = flow?.direction ?? (lang === "fa" ? "rtl" : "ltr");
    document.documentElement.dir = dir;
    document.documentElement.lang = lang;
  }, [flow?.direction, lang]);

  // Cmd/Ctrl+K
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // resizers
  const startResize = useCallback((which: "editor" | "inspector") => (e: React.MouseEvent) => {
    e.preventDefault();
    const isRTL = (document.documentElement.dir || "rtl") === "rtl";
    const startX = e.clientX;
    const startW = which === "editor" ? editorW : inspectorW;
    const onMove = (ev: MouseEvent) => {
      const dx = ev.clientX - startX;
      // editor sits at the start side, inspector at the end side
      const editorDelta = isRTL ? -dx : dx;
      const inspectorDelta = isRTL ? dx : -dx;
      if (which === "editor") setEditorW(Math.min(640, Math.max(260, startW + editorDelta)));
      else setInspectorW(Math.min(560, Math.max(280, startW + inspectorDelta)));
    };
    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  }, [editorW, inspectorW]);

  const anyFilter = filters.onlyMainPath || filters.onlyErrors || filters.onlyApis || filters.onlyScreens;

  return (
    <div className="h-screen flex flex-col bg-bg text-ink overflow-hidden">
      <Toolbar onExamples={() => setExamplesOpen(true)} onPalette={() => setPaletteOpen(true)} />

      <div className="flex-1 flex min-h-0">
        {/* Editor */}
        {editorOpen && (
          <>
            <section className="shrink-0 flex flex-col panel border-y-0 border-s-0" style={{ width: editorW }}>
              <PanelHeader
                title={lang === "fa" ? "ویرایشگر" : "Editor"}
                onClose={() => setEditorOpen(false)}
                side="start"
              />
              <div className="flex-1 min-h-0"><EditorPanel /></div>
            </section>
            <div onMouseDown={startResize("editor")} className="w-1 cursor-col-resize hover:bg-brand/40 transition shrink-0" />
          </>
        )}

        {/* Canvas */}
        <section className="flex-1 min-w-0 relative">
          {!editorOpen && (
            <button onClick={() => setEditorOpen(true)} className="absolute top-3 start-3 z-10 panel rounded-lg h-8 px-2.5 text-[12px] text-muted hover:text-ink flex items-center gap-1.5">
              <PanelLeftClose size={14} /> {lang === "fa" ? "ویرایشگر" : "Editor"}
            </button>
          )}
          {!inspectorOpen && (
            <button onClick={() => setInspectorOpen(true)} className="absolute top-3 end-3 z-10 panel rounded-lg h-8 px-2.5 text-[12px] text-muted hover:text-ink flex items-center gap-1.5">
              <PanelRightClose size={14} /> {lang === "fa" ? "بازرس" : "Inspector"}
            </button>
          )}

          {/* filter chips */}
          {anyFilter && (
            <div className="absolute bottom-3 start-1/2 -translate-x-1/2 z-10 panel rounded-full h-9 px-3 flex items-center gap-2 shadow-lg">
              <Filter size={14} className="text-brand" />
              <span className="text-[12px] text-ink">
                {filters.onlyMainPath && (lang === "fa" ? "فقط مسیر اصلی" : "Main path")}
                {filters.onlyErrors && (lang === "fa" ? "فقط خطاها" : "Errors")}
                {filters.onlyApis && (lang === "fa" ? "فقط APIها" : "APIs")}
                {filters.onlyScreens && (lang === "fa" ? "فقط صفحه‌ها" : "Screens")}
              </span>
              <button onClick={() => setFilters({ onlyMainPath: false, onlyErrors: false, onlyApis: false, onlyScreens: false })} className="text-faint hover:text-ink"><X size={13} /></button>
            </div>
          )}

          <FlowCanvas />

          {/* first-run hints */}
          {showHints && (
            <div className="absolute bottom-4 end-4 z-20 w-72 panel rounded-2xl p-4 shadow-2xl animate-pop">
              <div className="flex items-start justify-between">
                <div className="text-[13px] font-bold text-ink mb-1">{lang === "fa" ? "به مسیرنما خوش آمدی 👋" : "Welcome to MasirNama 👋"}</div>
                <button onClick={() => setShowHints(false)} className="text-faint hover:text-ink"><X size={15} /></button>
              </div>
              <p className="text-[12px] text-muted leading-relaxed mb-3">
                {lang === "fa" ? "از یک طرف متن را تغییر بده، طرف دیگر خروجی را ببین." : "Change the text on one side, see the output on the other."}
              </p>
              <div className="flex gap-2">
                <button onClick={() => { newFlow(); setShowHints(false); }} className="flex-1 inline-flex items-center justify-center gap-1.5 h-8 rounded-lg bg-brand text-white text-[12px] font-medium">
                  <Zap size={13} /> {lang === "fa" ? "ساخت فلو در ۳۰ ثانیه" : "Build in 30s"}
                </button>
                <button onClick={() => { setExamplesOpen(true); setShowHints(false); }} className="flex-1 inline-flex items-center justify-center gap-1.5 h-8 rounded-lg border border-border text-muted text-[12px] font-medium hover:text-ink">
                  <BookOpen size={13} /> {lang === "fa" ? "نمونه‌ها" : "Examples"}
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Inspector */}
        {inspectorOpen && (
          <>
            <div onMouseDown={startResize("inspector")} className="w-1 cursor-col-resize hover:bg-brand/40 transition shrink-0" />
            <section className="shrink-0 flex flex-col" style={{ width: inspectorW }}>
              <PanelHeader
                title={lang === "fa" ? "بازرس" : "Inspector"}
                onClose={() => setInspectorOpen(false)}
                side="end"
              />
              <div className="flex-1 min-h-0"><InspectorPanel /></div>
            </section>
          </>
        )}
      </div>

      <ExamplesPanel open={examplesOpen} onClose={() => setExamplesOpen(false)} />
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} onExamples={() => { setPaletteOpen(false); setExamplesOpen(true); }} />
    </div>
  );
}

function PanelHeader({ title, onClose, side }: { title: string; onClose: () => void; side: "start" | "end" }) {
  return (
    <div className="flex items-center justify-between h-9 px-3 panel border-x-0 border-t-0 shrink-0">
      <span className="text-[11px] font-bold uppercase tracking-wide text-faint">{title}</span>
      <button onClick={onClose} className="text-faint hover:text-ink">
        {side === "start" ? <PanelLeftClose size={15} /> : <PanelRightClose size={15} />}
      </button>
    </div>
  );
}
