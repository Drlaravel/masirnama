"use client";

import { X } from "lucide-react";
import { useFlowStore } from "@/store/flowStore";
import { EXAMPLES } from "@/lib/examples";

export default function ExamplesPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const loadDSL = useFlowStore((s) => s.loadDSL);
  const lang = useFlowStore((s) => s.uiLanguage);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onClick={onClose}>
      <div
        className="w-full max-w-2xl max-h-[80vh] overflow-hidden rounded-2xl panel shadow-2xl animate-pop flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 h-14 border-b hairline">
          <h2 className="text-[15px] font-bold text-ink">{lang === "fa" ? "نمونه‌های آماده" : "Ready-made examples"}</h2>
          <button onClick={onClose} className="text-muted hover:text-ink p-1"><X size={18} /></button>
        </div>
        <div className="p-4 overflow-y-auto grid sm:grid-cols-2 gap-2">
          {EXAMPLES.map((ex) => (
            <button
              key={ex.id}
              onClick={() => { loadDSL(ex.dsl); onClose(); }}
              className="text-start rounded-xl border hairline p-3.5 hover:bg-brand-weak/50 hover:border-brand/40 transition"
            >
              <div className="flex items-center gap-2">
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${ex.lang === "fa" ? "bg-brand-weak text-brand" : "bg-emerald-500/15 text-emerald-600"}`}>
                  {ex.lang === "fa" ? "فارسی" : "EN"}
                </span>
                <span className="text-[13.5px] font-semibold text-ink">{ex.title}</span>
              </div>
              <div className="text-[11.5px] text-muted mt-1.5 line-clamp-2 leading-relaxed" dir="auto">
                {ex.dsl.split("\n").find((l) => l.startsWith("#"))?.replace(/^#\s*/, "") || ex.title}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
