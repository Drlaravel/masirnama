/**
 * Auto-layout. We use dagre (@dagrejs/dagre) — a small, battle-tested layered
 * graph layout that maps perfectly onto product flows (clear ranks = steps).
 * ELK is more powerful but heavier and async; dagre keeps the 30-second promise.
 *
 * RTL is handled by laying out left-to-right and mirroring x, so the reading
 * direction matches the UI without fighting dagre's coordinate system.
 */
import dagre from "@dagrejs/dagre";
import type { Flow, Direction } from "@/types/flow";

const NODE_W = 230;
const NODE_H = 92;

export function layout(flow: Flow, direction: Direction): Flow {
  const g = new dagre.graphlib.Graph();
  g.setGraph({ rankdir: "LR", nodesep: 48, ranksep: 90, marginx: 24, marginy: 24 });
  g.setDefaultEdgeLabel(() => ({}));

  flow.nodes.forEach((n) => {
    const w = n.type === "question" ? 150 : NODE_W;
    const h = n.type === "question" ? 150 : NODE_H;
    g.setNode(n.id, { width: w, height: h });
  });
  flow.edges
    .filter((e) => !e.dangling)
    .forEach((e) => g.setEdge(e.source, e.target));

  try {
    dagre.layout(g);
  } catch {
    // Never crash on a degenerate graph — fall back to a simple grid.
    flow.nodes.forEach((n, i) => (n.position = { x: (i % 4) * 260, y: Math.floor(i / 4) * 140 }));
    return flow;
  }

  // find bounds for mirroring
  let maxX = 0;
  flow.nodes.forEach((n) => {
    const p = g.node(n.id);
    if (p) maxX = Math.max(maxX, p.x);
  });

  flow.nodes.forEach((n) => {
    const p = g.node(n.id);
    if (!p) return;
    const x = direction === "rtl" ? maxX - p.x : p.x;
    n.position = { x: x - NODE_W / 2, y: p.y - NODE_H / 2 };
  });

  return flow;
}
