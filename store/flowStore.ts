/**
 * Global state (Zustand + persist).
 *
 * Why Zustand: tiny, no boilerplate, selector-based re-renders, and a clean
 * `persist` middleware for the "auto-save last flow" requirement. The store is
 * intentionally backend-ready — swapping `persist` for a sync layer later is a
 * one-file change.
 */
"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Flow, Lang, Direction, ThemePref, ValidationMessage } from "@/types/flow";
import { parse } from "@/lib/parser";
import { validate } from "@/lib/validator";
import { layout } from "@/lib/layout";
import { DEFAULT_EXAMPLE_DSL } from "@/lib/examples";

export type DirectionPref = Direction | "auto";

/** Visibility filters for the canvas. */
export interface ViewFilters {
  onlyMainPath: boolean;
  onlyErrors: boolean;
  onlyApis: boolean;
  onlyScreens: boolean;
}

interface FlowState {
  // editor
  source: string;
  autoRender: boolean;

  // derived
  flow: Flow | null;
  messages: ValidationMessage[];
  mixedLanguage: boolean;

  // ui prefs
  uiLanguage: Lang;
  directionPref: DirectionPref;
  theme: ThemePref;
  filters: ViewFilters;

  // selection
  selectedNodeId: string | null;
  selectedEdgeId: string | null;

  // history (lightweight undo/redo of the source)
  past: string[];
  future: string[];

  // actions
  setSource: (s: string, record?: boolean) => void;
  render: () => void;
  newFlow: () => void;
  loadDSL: (dsl: string) => void;
  reset: () => void;
  setAutoRender: (v: boolean) => void;
  setUiLanguage: (l: Lang) => void;
  setDirectionPref: (d: DirectionPref) => void;
  setTheme: (t: ThemePref) => void;
  setFilters: (f: Partial<ViewFilters>) => void;
  selectNode: (id: string | null) => void;
  selectEdge: (id: string | null) => void;
  undo: () => void;
  redo: () => void;
}

/** The compile pipeline: text -> Flow (parsed, validated, laid out). */
function compile(source: string, directionPref: DirectionPref): {
  flow: Flow;
  messages: ValidationMessage[];
  mixed: boolean;
} {
  const result = parse(source);
  const dir: Direction =
    directionPref === "auto" ? result.flow.direction : directionPref;
  result.flow.direction = dir;
  const validation = validate(result.flow, result.messages, result.mixedLanguage);
  result.flow.validation = validation;
  layout(result.flow, dir);
  return { flow: result.flow, messages: validation, mixed: result.mixedLanguage };
}

export const useFlowStore = create<FlowState>()(
  persist(
    (set, get) => ({
      source: DEFAULT_EXAMPLE_DSL,
      autoRender: true,
      flow: null,
      messages: [],
      mixedLanguage: false,
      uiLanguage: "fa",
      directionPref: "auto",
      theme: "system",
      filters: { onlyMainPath: false, onlyErrors: false, onlyApis: false, onlyScreens: false },
      selectedNodeId: null,
      selectedEdgeId: null,
      past: [],
      future: [],

      setSource: (s, record = true) => {
        const prev = get().source;
        set((st) => ({
          source: s,
          past: record && prev !== s ? [...st.past.slice(-49), prev] : st.past,
          future: record ? [] : st.future,
        }));
        if (get().autoRender) get().render();
      },

      render: () => {
        const { source, directionPref } = get();
        try {
          const { flow, messages, mixed } = compile(source, directionPref);
          set({ flow, messages, mixedLanguage: mixed });
        } catch (e) {
          // Defensive: the pipeline should never throw, but UI must survive it.
          set({
            messages: [
              {
                id: "fatal",
                level: "error",
                message:
                  get().uiLanguage === "fa"
                    ? "خطای غیرمنتظره در پردازش. لطفاً ورودی را بررسی کنید."
                    : "Unexpected processing error. Please check your input.",
              },
            ],
          });
          // eslint-disable-next-line no-console
          console.error(e);
        }
      },

      newFlow: () => {
        const blank =
          get().uiLanguage === "fa"
            ? "# فلوی جدید\n\nشروع: شروع\nصفحه: صفحه اول\n\nشروع -> صفحه اول\n"
            : "# New Flow\n\nstart: Start\nscreen: First Screen\n\nStart -> First Screen\n";
        get().setSource(blank);
        get().render();
      },

      loadDSL: (dsl) => {
        get().setSource(dsl);
        get().render();
      },

      reset: () => {
        get().setSource(DEFAULT_EXAMPLE_DSL);
        set({ selectedNodeId: null, selectedEdgeId: null, past: [], future: [] });
        get().render();
      },

      setAutoRender: (v) => {
        set({ autoRender: v });
        if (v) get().render();
      },
      setUiLanguage: (l) => set({ uiLanguage: l }),
      setDirectionPref: (d) => {
        set({ directionPref: d });
        get().render();
      },
      setTheme: (t) => set({ theme: t }),
      setFilters: (f) => set((st) => ({ filters: { ...st.filters, ...f } })),
      selectNode: (id) => set({ selectedNodeId: id, selectedEdgeId: null }),
      selectEdge: (id) => set({ selectedEdgeId: id, selectedNodeId: null }),

      undo: () => {
        const { past, source, future } = get();
        if (!past.length) return;
        const prev = past[past.length - 1];
        set({ source: prev, past: past.slice(0, -1), future: [source, ...future].slice(0, 50) });
        get().render();
      },
      redo: () => {
        const { future, source, past } = get();
        if (!future.length) return;
        const next = future[0];
        set({ source: next, future: future.slice(1), past: [...past, source].slice(-50) });
        get().render();
      },
    }),
    {
      name: "masirnama:flow",
      partialize: (s) => ({
        source: s.source,
        autoRender: s.autoRender,
        uiLanguage: s.uiLanguage,
        directionPref: s.directionPref,
        theme: s.theme,
      }),
    },
  ),
);
