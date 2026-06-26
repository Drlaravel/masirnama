/**
 * A tiny imperative bridge between the Toolbar and the React Flow canvas.
 * The canvas registers handlers on mount; the toolbar calls them. This avoids
 * threading refs through the whole tree and keeps components decoupled.
 */
export interface CanvasActions {
  fit: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
  exportImage: (format: "png" | "svg") => Promise<void>;
}

export const canvasActions: CanvasActions = {
  fit: () => {},
  zoomIn: () => {},
  zoomOut: () => {},
  exportImage: async () => {},
};
