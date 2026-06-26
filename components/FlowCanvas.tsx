"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  useReactFlow,
  MarkerType,
  type Node,
  type Edge,
  type NodeMouseHandler,
  type EdgeMouseHandler,
} from "@xyflow/react";
import { toPng, toSvg } from "html-to-image";
import FlowNode, { type FlowNodeData } from "@/components/nodes/FlowNode";
import { useFlowStore } from "@/store/flowStore";
import { canvasActions } from "@/lib/canvasBus";
import { mainPath } from "@/lib/generators";
import type { Flow } from "@/types/flow";

const nodeTypes = { masir: FlowNode };

/** Build React Flow nodes/edges from our domain Flow, honoring view filters. */
function build(flow: Flow, filters: ReturnType<typeof useFlowStore.getState>["filters"]) {
  let visible = new Set(flow.nodes.map((n) => n.id));

  if (filters.onlyMainPath) {
    const path = new Set(mainPath(flow).filter((n) => !["error", "note"].includes(n.type)).map((n) => n.id));
    visible = path;
  }
  if (filters.onlyErrors) {
    const errs = new Set(flow.nodes.filter((n) => n.type === "error").map((n) => n.id));
    // include direct neighbors of errors for context
    flow.edges.forEach((e) => {
      if (errs.has(e.target)) errs.add(e.source);
      if (errs.has(e.source)) errs.add(e.target);
    });
    visible = new Set([...visible].filter((id) => errs.has(id)));
  }
  if (filters.onlyApis) {
    visible = new Set(flow.nodes.filter((n) => n.type === "api" || n.meta.api).map((n) => n.id));
  }
  if (filters.onlyScreens) {
    visible = new Set(flow.nodes.filter((n) => n.type === "screen").map((n) => n.id));
  }

  const nodes: Node<FlowNodeData>[] = flow.nodes
    .filter((n) => visible.has(n.id))
    .map((n) => ({
      id: n.id,
      type: "masir",
      position: n.position,
      data: { node: n, lang: flow.language, direction: flow.direction },
      draggable: true,
    }));

  const edges: Edge[] = flow.edges
    .filter((e) => !e.dangling && visible.has(e.source) && visible.has(e.target))
    .map((e) => {
      const color =
        e.kind === "error" ? "rgb(var(--t-error))" :
        e.kind === "success" ? "rgb(var(--t-success))" :
        e.kind === "back" ? "rgb(var(--faint))" : "rgb(var(--faint))";
      return {
        id: e.id,
        source: e.source,
        target: e.target,
        label: e.label || undefined,
        animated: e.kind === "success",
        style: { stroke: color, strokeWidth: 1.8, strokeDasharray: e.kind === "back" ? "6 5" : undefined },
        labelStyle: { fill: "rgb(var(--ink))", fontWeight: 600 },
        markerEnd: { type: MarkerType.ArrowClosed, color, width: 18, height: 18 },
      };
    });

  return { nodes, edges };
}

function InnerCanvas() {
  const flow = useFlowStore((s) => s.flow);
  const filters = useFlowStore((s) => s.filters);
  const selectNode = useFlowStore((s) => s.selectNode);
  const selectEdge = useFlowStore((s) => s.selectEdge);
  const selectedNodeId = useFlowStore((s) => s.selectedNodeId);
  const rf = useReactFlow();
  const wrapRef = useRef<HTMLDivElement>(null);

  const { nodes, edges } = useMemo(
    () => (flow ? build(flow, filters) : { nodes: [], edges: [] }),
    [flow, filters],
  );

  // Re-fit whenever the structure changes substantially.
  const sig = `${nodes.length}:${edges.length}:${flow?.direction}`;
  useEffect(() => {
    const id = setTimeout(() => rf.fitView({ padding: 0.2, duration: 300 }), 60);
    return () => clearTimeout(id);
  }, [sig, rf]);

  // register imperative actions for the toolbar
  useEffect(() => {
    canvasActions.fit = () => rf.fitView({ padding: 0.2, duration: 300 });
    canvasActions.zoomIn = () => rf.zoomIn({ duration: 150 });
    canvasActions.zoomOut = () => rf.zoomOut({ duration: 150 });
    canvasActions.exportImage = async (format) => {
      const el = wrapRef.current?.querySelector(".react-flow__viewport") as HTMLElement | null;
      if (!el) return;
      const opts = { backgroundColor: getComputedStyle(document.body).backgroundColor, pixelRatio: 2 };
      const dataUrl = format === "png" ? await toPng(el, opts) : await toSvg(el, opts);
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `masirnama-flow.${format}`;
      a.click();
    };
  }, [rf]);

  const onNodeClick: NodeMouseHandler = useCallback((_, n) => selectNode(n.id), [selectNode]);
  const onEdgeClick: EdgeMouseHandler = useCallback((_, e) => selectEdge(e.id), [selectEdge]);
  const onPaneClick = useCallback(() => selectNode(null), [selectNode]);

  const styledNodes = useMemo(
    () => nodes.map((n) => ({ ...n, selected: n.id === selectedNodeId })),
    [nodes, selectedNodeId],
  );

  return (
    <div ref={wrapRef} className="w-full h-full">
      <ReactFlow
        nodes={styledNodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodeClick={onNodeClick}
        onEdgeClick={onEdgeClick}
        onPaneClick={onPaneClick}
        fitView
        minZoom={0.2}
        maxZoom={2}
        proOptions={{ hideAttribution: true }}
        defaultEdgeOptions={{ type: "smoothstep" }}
      >
        <Background variant={BackgroundVariant.Dots} gap={22} size={1} color="rgb(var(--border))" />
        <Controls showInteractive={false} />
        <MiniMap
          pannable
          zoomable
          nodeColor={(n) => `rgb(var(--t-${(n.data as FlowNodeData).node.type}))`}
          maskColor="rgb(0 0 0 / 0.06)"
          style={{ background: "rgb(var(--surface))" }}
        />
      </ReactFlow>
    </div>
  );
}

export default function FlowCanvas() {
  const flow = useFlowStore((s) => s.flow);
  const lang = useFlowStore((s) => s.uiLanguage);
  if (!flow || flow.nodes.length === 0) {
    return (
      <div className="w-full h-full grid place-items-center text-center px-8">
        <div className="max-w-xs">
          <div className="text-faint text-sm leading-relaxed">
            {lang === "fa"
              ? "از سمت راست متن را بنویس، اینجا مسیر را ببین. یک مرحله با «صفحه: ...» شروع کن."
              : "Write text on the side, see the path here. Start a step with \"screen: ...\"."}
          </div>
        </div>
      </div>
    );
  }
  return (
    <ReactFlowProvider>
      <InnerCanvas />
    </ReactFlowProvider>
  );
}
