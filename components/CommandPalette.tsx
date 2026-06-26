"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, CornerDownLeft } from "lucide-react";
import { useFlowStore } from "@/store/flowStore";
import { canvasActions } from "@/lib/canvasBus";
import { toJSON, toMarkdown, toMermaid, download } from "@/lib/exporters";

interface Cmd {
  id: string;
  label: { fa: string; en: string };
  run: () => void;
  hint?: string;
}

export default function CommandPalette({
  open,
  onClose,
  onExamples,
}: {
  open: boolean;
  onClose: () => void;
  onExamples: () => void;
}) {
  const s = useFlowStore();
  const lang = s.uiLanguage;
  const [q, setQ] = useState("");
  const [idx, setIdx] = useState(0);

  const commands: Cmd[] = useMemo(() => {
    const base: Cmd[] = [
      { id: "render", label: { fa: "رندر فلو", en: "Render flow" }, run: () => s.render() },
      { id: "new", label: { fa: "فلوی جدید", en: "New flow" }, run: () => s.newFlow() },
      { id: "examples", label: { fa: "باز کردن نمونه‌ها", en: "Open examples" }, run: onExamples },
      { id: "fit", label: { fa: "تناسب نما", en: "Fit view" }, run: () => canvasActions.fit() },
      { id: "json", label: { fa: "خروجی JSON", en: "Export JSON" }, run: () => s.flow && download("masirnama.json", toJSON(s.flow), "application/json") },
      { id: "md", label: { fa: "خروجی Markdown", en: "Export Markdown" }, run: () => s.flow && download("masirnama.md", toMarkdown(s.flow), "text/markdown") },
      { id: "mermaid", label: { fa: "خروجی Mermaid", en: "Export Mermaid" }, run: () => s.flow && download("masirnama.mmd", toMermaid(s.flow), "text/plain") },
      { id: "png", label: { fa: "خروجی PNG", en: "Export PNG" }, run: () => canvasActions.exportImage("png") },
      { id: "theme", label: { fa: "تغییر تم", en: "Toggle theme" }, run: () => s.setTheme(s.theme === "dark" ? "light" : "dark") },
      { id: "rtl", label: { fa: "جهت راست‌به‌چپ", en: "Direction RTL" }, run: () => s.setDirectionPref("rtl") },
      { id: "ltr", label: { fa: "جهت چپ‌به‌راست", en: "Direction LTR" }, run: () => s.setDirectionPref("ltr") },
      { id: "fa", label: { fa: "زبان فارسی", en: "Language Persian" }, run: () => s.setUiLanguage("fa") },
      { id: "en", label: { fa: "زبان انگلیسی", en: "Language English" }, run: () => s.setUiLanguage("en") },
      { id: "mainpath", label: { fa: "فقط مسیر اصلی", en: "Only main path" }, run: () => s.setFilters({ onlyMainPath: !s.filters.onlyMainPath, onlyErrors: false, onlyApis: false, onlyScreens: false }) },
      { id: "onlyerr", label: { fa: "فقط مسیر خطا", en: "Only error paths" }, run: () => s.setFilters({ onlyErrors: !s.filters.onlyErrors, onlyMainPath: false, onlyApis: false, onlyScreens: false }) },
      { id: "onlyapi", label: { fa: "فقط APIها", en: "Only APIs" }, run: () => s.setFilters({ onlyApis: !s.filters.onlyApis, onlyMainPath: false, onlyErrors: false, onlyScreens: false }) },
      { id: "onlyscreen", label: { fa: "فقط صفحه‌ها", en: "Only screens" }, run: () => s.setFilters({ onlyScreens: !s.filters.onlyScreens, onlyMainPath: false, onlyErrors: false, onlyApis: false }) },
      { id: "clearfilter", label: { fa: "پاک کردن فیلترها", en: "Clear filters" }, run: () => s.setFilters({ onlyScreens: false, onlyMainPath: false, onlyErrors: false, onlyApis: false }) },
    ];
    // node search entries
    const nodeCmds: Cmd[] = (s.flow?.nodes ?? []).map((n) => ({
      id: `node-${n.id}`,
      label: { fa: `رفتن به: ${n.title}`, en: `Go to: ${n.title}` },
      hint: n.type,
      run: () => { s.selectNode(n.id); canvasActions.fit(); },
    }));
    return [...base, ...nodeCmds];
  }, [s, onExamples]);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return commands;
    return commands.filter((c) => (c.label.fa + " " + c.label.en).toLowerCase().includes(query));
  }, [q, commands]);

  useEffect(() => { setIdx(0); }, [q, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowDown") { e.preventDefault(); setIdx((i) => Math.min(i + 1, filtered.length - 1)); }
      else if (e.key === "ArrowUp") { e.preventDefault(); setIdx((i) => Math.max(i - 1, 0)); }
      else if (e.key === "Enter") { e.preventDefault(); filtered[idx]?.run(); onClose(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, filtered, idx, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] bg-black/40 px-4" onClick={onClose}>
      <div className="w-full max-w-lg rounded-2xl panel shadow-2xl overflow-hidden animate-pop" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 px-4 h-12 border-b hairline">
          <Search size={16} className="text-faint" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={lang === "fa" ? "جستجوی دستور یا مرحله…" : "Search commands or steps…"}
            className="flex-1 bg-transparent outline-none text-[14px] text-ink placeholder:text-faint"
          />
          <kbd className="text-[10px] text-faint border border-border rounded px-1.5 py-0.5">ESC</kbd>
        </div>
        <div className="max-h-[50vh] overflow-y-auto py-1.5">
          {filtered.length === 0 && (
            <div className="px-4 py-6 text-center text-[13px] text-faint">{lang === "fa" ? "موردی پیدا نشد." : "No results."}</div>
          )}
          {filtered.map((c, i) => (
            <button
              key={c.id}
              onMouseEnter={() => setIdx(i)}
              onClick={() => { c.run(); onClose(); }}
              className={`w-full text-start flex items-center gap-2 px-4 h-9 text-[13px] transition ${i === idx ? "bg-brand-weak text-brand" : "text-ink hover:bg-brand-weak/40"}`}
            >
              <span className="flex-1">{c.label[lang]}</span>
              {c.hint && <span className="text-[10px] text-faint">{c.hint}</span>}
              {i === idx && <CornerDownLeft size={13} className="text-faint" />}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
