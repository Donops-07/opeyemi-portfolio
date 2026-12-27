import React, { useRef } from "react";
import { useAppStore } from "../store/app-store.js";
import { useSceneEngine } from "../hooks/useSceneEngine.js";

/**
 * Transparent, Z-Index-Layered Three.js WebGL Stage + Imperative Hover Tag.
 * Automatically degrades to a crisp static editorial grid in FALLBACK_2D mode.
 */
export const StageCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageLayerRef = useRef<HTMLDivElement | null>(null);
  const hoverTagRef = useRef<HTMLDivElement | null>(null);
  const { stage, webglFallbackReason, canEnable3D, enable3DMode } = useAppStore();

  useSceneEngine(canvasRef, stageLayerRef, hoverTagRef);

  if (stage === "FALLBACK_2D") {
    return (
      <div className="fallback-status-bar mono" role="status" aria-live="polite">
        <span className="fallback-status-label">
          {webglFallbackReason === "REDUCED_MOTION_PREFERENCE"
            ? "REDUCED MOTION · 2D MODE"
            : "2D SAFE MODE"}
        </span>
        {canEnable3D && (
          <button
            type="button"
            className="fallback-enable-btn mono"
            onClick={enable3DMode}
          >
            ENABLE 3D
          </button>
        )}
      </div>
    );
  }

  return (
    <>
      <div ref={stageLayerRef} className="webgl-stage-layer" aria-hidden="true">
        <canvas ref={canvasRef} className="webgl-canvas" />
      </div>
      {/* Imperatively positioned 3D raycast hover label (zero React re-renders) */}
      <div ref={hoverTagRef} className="three-hover-tag mono" aria-hidden="true" />
    </>
  );
};
