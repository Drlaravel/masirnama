"use client";

import { memo } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import {
  Play, Square, Monitor, MousePointerClick, HelpCircle, CheckCircle2,
  XCircle, Globe, Database, Zap, Clock, Bell, CreditCard, ExternalLink, StickyNote, AlertTriangle,
} from "lucide-react";
import type { FlowNode as TFlowNode, NodeType, Lang } from "@/types/flow";
import { TYPE_LABEL } from "@/lib/language";

const ICONS: Record<NodeType, React.ComponentType<{ size?: number }>> = {
  start: Play, end: Square, screen: Monitor, action: MousePointerClick,
  question: HelpCircle, success: CheckCircle2, error: XCircle, api: Globe,
  database: Database, event: Zap, wait: Clock, notification: Bell,
  payment: CreditCard, external: ExternalLink, note: StickyNote,
};

export interface FlowNodeData {
  node: TFlowNode;
  lang: Lang;
  direction: "rtl" | "ltr";
  [key: string]: unknown;
}

function FlowNodeComp({ data, selected }: NodeProps) {
  const { node, lang, direction } = data as FlowNodeData;
  const Icon = ICONS[node.type] ?? Monitor;
  const color = `var(--t-${node.type})`;
  const isQuestion = node.type === "question";
  const isPill = node.type === "start" || node.type === "end" || node.type === "success";
  const hasWarn = node.warnings.length > 0;
  const startSide = direction === "rtl" ? Position.Right : Position.Left;
  const endSide = direction === "rtl" ? Position.Left : Position.Right;

  return (
    <div
      dir={direction}
      className="relative animate-pop"
      style={{ width: isQuestion ? 150 : 230 }}
    >
      <Handle type="target" position={startSide} style={{ background: color, width: 8, height: 8, border: "none" }} />
      <Handle type="source" position={endSide} style={{ background: color, width: 8, height: 8, border: "none" }} />

      {hasWarn && (
        <div
          className="absolute -top-2 -inset-inline-start-2 z-10 grid place-items-center w-5 h-5 rounded-full bg-amber-400 text-black shadow"
          style={{ insetInlineStart: -8, top: -8 }}
          title={node.warnings.join("\n")}
        >
          <AlertTriangle size={12} />
        </div>
      )}

      <div
        className="rounded-xl border bg-surface transition shadow-sm"
        style={{
          borderColor: selected ? color : "rgb(var(--border))",
          boxShadow: selected ? `0 0 0 2px ${color}` : undefined,
          borderRadius: isQuestion ? 16 : 12,
        }}
      >
        {/* accent bar */}
        <div style={{ height: 5, background: color, borderRadius: "11px 11px 0 0" }} />
        <div className="p-3">
          <div className="flex items-center gap-2 mb-1.5" style={{ color }}>
            <Icon size={14} />
            <span
              className="text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-full"
              style={{ background: `color-mix(in srgb, ${color} 14%, transparent)` }}
            >
              {lang === "fa" ? TYPE_LABEL[node.type].fa : TYPE_LABEL[node.type].en}
            </span>
            {node.meta.priority && (
              <span className="text-[10px] text-faint ms-auto">{node.meta.priority}</span>
            )}
          </div>
          <div className="text-[13.5px] font-semibold leading-snug text-ink break-words">{node.title}</div>
          {node.meta.description && (
            <div className="text-[11.5px] text-muted leading-relaxed mt-1 line-clamp-2 break-words">
              {node.meta.description}
            </div>
          )}
          {node.meta.action && (
            <div className="flex items-center gap-1.5 mt-2 pt-2 border-t hairline text-[11px] font-medium text-ink">
              <MousePointerClick size={12} style={{ color }} />
              <span className="truncate">{node.meta.action}</span>
            </div>
          )}
          {node.type === "api" && node.meta.api && (
            <div className="mt-2 text-[10.5px] font-mono text-muted truncate" dir="ltr">{node.meta.api}</div>
          )}
        </div>
      </div>
    </div>
  );
}

export default memo(FlowNodeComp);
