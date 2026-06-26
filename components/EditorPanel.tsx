"use client";

import dynamic from "next/dynamic";
import { useMemo } from "react";
import { EditorView } from "@uiw/react-codemirror";
import { useFlowStore } from "@/store/flowStore";

/**
 * CodeMirror over Monaco: lighter bundle, first-class RTL, and no web-worker
 * setup friction in Next.js. We keep it as a plain-text editor (the DSL is line
 * oriented) and rely on the live preview + validation for feedback.
 */
const CodeMirror = dynamic(() => import("@uiw/react-codemirror"), { ssr: false });

export default function EditorPanel() {
  const source = useFlowStore((s) => s.source);
  const setSource = useFlowStore((s) => s.setSource);
  const flow = useFlowStore((s) => s.flow);
  const theme = useFlowStore((s) => s.theme);

  const dir = flow?.direction ?? "rtl";
  const dark =
    theme === "dark" ||
    (theme === "system" && typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches);

  const extensions = useMemo(
    () => [
      EditorView.lineWrapping,
      EditorView.contentAttributes.of({ dir, "aria-label": "MasirNama DSL editor" }),
      EditorView.theme({
        "&": { backgroundColor: "transparent" },
        ".cm-gutters": { backgroundColor: "transparent", border: "none", color: "rgb(var(--faint))" },
        ".cm-activeLine": { backgroundColor: "rgb(var(--brand) / 0.04)" },
        ".cm-activeLineGutter": { backgroundColor: "transparent" },
        ".cm-cursor": { borderLeftColor: "rgb(var(--brand))" },
      }),
    ],
    [dir],
  );

  return (
    <div className="h-full overflow-hidden">
      <CodeMirror
        value={source}
        onChange={(v) => setSource(v)}
        extensions={extensions}
        theme={dark ? "dark" : "light"}
        basicSetup={{
          lineNumbers: true,
          foldGutter: false,
          highlightActiveLine: true,
          highlightActiveLineGutter: true,
          autocompletion: false,
          bracketMatching: false,
        }}
        height="100%"
        style={{ height: "100%" }}
      />
    </div>
  );
}
