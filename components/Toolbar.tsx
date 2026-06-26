"use client";

import { useRef } from "react";
import {
  Play, Zap, FilePlus2, FolderOpen, Save, Upload, RotateCcw, Copy, Share2,
  Sun, Moon, Monitor, ZoomIn, ZoomOut, Maximize, Command, Undo2, Redo2,
} from "lucide-react";
import { useFlowStore } from "@/store/flowStore";
import { Btn, t } from "@/components/ui";
import { canvasActions } from "@/lib/canvasBus";
import { toJSON, toMarkdown, toMermaid, toShareText, download } from "@/lib/exporters";

export default function Toolbar({
  onExamples,
  onPalette,
}: {
  onExamples: () => void;
  onPalette: () => void;
}) {
  const s = useFlowStore();
  const lang = s.uiLanguage;
  const fileRef = useRef<HTMLInputElement>(null);

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      /* clipboard may be blocked; ignore silently */
    }
  };

  const onImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => s.loadDSL(String(reader.result || ""));
    reader.readAsText(f);
    e.target.value = "";
  };

  const Divider = () => <div className="w-px h-5 bg-border mx-1 shrink-0" />;

  return (
    <div className="flex items-center gap-1 px-2 h-12 panel border-x-0 border-t-0 overflow-x-auto">
      {/* brand */}
      <div className="flex items-center gap-2 pe-2 shrink-0">
        <div className="w-7 h-7 rounded-lg bg-brand grid place-items-center text-white font-bold text-sm">م</div>
        <div className="leading-none">
          <div className="text-[13px] font-bold text-ink">{t(lang, "appName")}</div>
          <div className="text-[10px] text-faint">{t(lang, "tagline")}</div>
        </div>
      </div>
      <Divider />

      <Btn variant="primary" onClick={() => s.render()} title="Render"><Play size={14} />{t(lang, "render")}</Btn>
      <Btn active={s.autoRender} onClick={() => s.setAutoRender(!s.autoRender)} title="Auto render"><Zap size={14} /></Btn>
      <Divider />

      <Btn onClick={() => s.newFlow()} title={t(lang, "newFlow")}><FilePlus2 size={14} /></Btn>
      <Btn onClick={onExamples} title={t(lang, "loadExample")}><FolderOpen size={14} /></Btn>
      <Btn onClick={() => s.render()} title={t(lang, "save")}><Save size={14} /></Btn>
      <Btn onClick={() => fileRef.current?.click()} title={t(lang, "import")}><Upload size={14} /></Btn>
      <input ref={fileRef} type="file" accept=".txt,.masir,.md" hidden onChange={onImportFile} />
      <Divider />

      <Btn onClick={() => s.undo()} disabled={!s.past.length} title="Undo"><Undo2 size={14} /></Btn>
      <Btn onClick={() => s.redo()} disabled={!s.future.length} title="Redo"><Redo2 size={14} /></Btn>
      <Divider />

      {/* exports */}
      <Btn onClick={() => s.flow && download("masirnama.json", toJSON(s.flow), "application/json")} title="Export JSON">JSON</Btn>
      <Btn onClick={() => s.flow && download("masirnama.md", toMarkdown(s.flow), "text/markdown")} title="Export Markdown">MD</Btn>
      <Btn onClick={() => s.flow && download("masirnama.mmd", toMermaid(s.flow), "text/plain")} title="Export Mermaid">Mermaid</Btn>
      <Btn onClick={() => canvasActions.exportImage("png")} title="Export PNG">PNG</Btn>
      <Btn onClick={() => canvasActions.exportImage("svg")} title="Export SVG">SVG</Btn>
      <Btn onClick={() => copy(s.source)} title={t(lang, "copyCode")}><Copy size={14} /></Btn>
      <Btn onClick={() => s.flow && copy(toShareText(s.flow))} title={t(lang, "copyShare")}><Share2 size={14} /></Btn>
      <Divider />

      {/* zoom */}
      <Btn onClick={() => canvasActions.zoomOut()} title="Zoom out"><ZoomOut size={14} /></Btn>
      <Btn onClick={() => canvasActions.zoomIn()} title="Zoom in"><ZoomIn size={14} /></Btn>
      <Btn onClick={() => canvasActions.fit()} title={t(lang, "fit")}><Maximize size={14} /></Btn>
      <Divider />

      {/* direction */}
      <div className="flex items-center rounded-lg bg-elevated border border-border p-0.5 shrink-0">
        {(["rtl", "ltr", "auto"] as const).map((d) => (
          <button
            key={d}
            onClick={() => s.setDirectionPref(d)}
            className={`px-2 h-6 rounded-md text-[11px] font-semibold transition ${
              s.directionPref === d ? "bg-brand text-white" : "text-muted hover:text-ink"
            }`}
          >
            {d === "auto" ? (lang === "fa" ? "خودکار" : "Auto") : d.toUpperCase()}
          </button>
        ))}
      </div>

      {/* language */}
      <div className="flex items-center rounded-lg bg-elevated border border-border p-0.5 shrink-0">
        {(["fa", "en"] as const).map((l) => (
          <button
            key={l}
            onClick={() => s.setUiLanguage(l)}
            className={`px-2 h-6 rounded-md text-[11px] font-semibold transition ${
              s.uiLanguage === l ? "bg-brand text-white" : "text-muted hover:text-ink"
            }`}
          >
            {l === "fa" ? "فا" : "EN"}
          </button>
        ))}
      </div>

      {/* theme */}
      <div className="flex items-center rounded-lg bg-elevated border border-border p-0.5 shrink-0">
        <button onClick={() => s.setTheme("light")} className={`px-1.5 h-6 rounded-md ${s.theme === "light" ? "bg-brand text-white" : "text-muted"}`}><Sun size={13} /></button>
        <button onClick={() => s.setTheme("dark")} className={`px-1.5 h-6 rounded-md ${s.theme === "dark" ? "bg-brand text-white" : "text-muted"}`}><Moon size={13} /></button>
        <button onClick={() => s.setTheme("system")} className={`px-1.5 h-6 rounded-md ${s.theme === "system" ? "bg-brand text-white" : "text-muted"}`}><Monitor size={13} /></button>
      </div>

      <Divider />
      <Btn onClick={onPalette} title="Command Palette (Ctrl/Cmd+K)"><Command size={14} />K</Btn>
      <Btn variant="danger" onClick={() => s.reset()} title={t(lang, "reset")}><RotateCcw size={14} /></Btn>
    </div>
  );
}
