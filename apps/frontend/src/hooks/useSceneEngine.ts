import { useEffect, useRef, type RefObject } from "react";
import { useAppStore } from "../store/app-store.js";
import { SceneEngine } from "../three/SceneEngine.js";

/**
 * Bidirectional imperative bridge between React store and transparent Three.js SceneEngine.
 * Zero per-frame setState; syncs hover/click between HTML UI and 3D hardware centerpieces.
 */
export function useSceneEngine(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  stageLayerRef: RefObject<HTMLDivElement | null>,
  hoverTagRef: RefObject<HTMLDivElement | null>
): void {
  const {
    stage,
    persona,
    activeTheme,
    paState,
    hoveredGatePersona,
    hoveredPartId,
    selectedCaseId,
    devFocusedArchNode,
    selectedStoryId,
    markSceneReady,
    triggerWebGLFallback,
    togglePAOpen,
    setHoveredPartId,
    setSelectedCaseId,
    setDevFocusedArchNode,
    setSelectedStoryId,
  } = useAppStore();

  const engineRef = useRef<SceneEngine | null>(null);
  const callbacksRef = useRef({
    togglePAOpen,
    setHoveredPartId,
    setSelectedCaseId,
    setDevFocusedArchNode,
    setSelectedStoryId,
    persona,
    activeTheme,
    paState,
    selectedCaseId,
    devFocusedArchNode,
    selectedStoryId,
  });
  callbacksRef.current = {
    togglePAOpen,
    setHoveredPartId,
    setSelectedCaseId,
    setDevFocusedArchNode,
    setSelectedStoryId,
    persona,
    activeTheme,
    paState,
    selectedCaseId,
    devFocusedArchNode,
    selectedStoryId,
  };

  useEffect(() => {
    if (stage === "FALLBACK_2D") return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    let engine: SceneEngine;
    try {
      engine = new SceneEngine(canvas, stageLayerRef.current, hoverTagRef.current, {
        onReady: () => markSceneReady(),
        onPAClick: () => callbacksRef.current.togglePAOpen(),
        onHoverPart: (partId) => callbacksRef.current.setHoveredPartId(partId),
        onSelectPart: (payload) => {
          const cur = callbacksRef.current;
          if (cur.persona === "client" && payload.caseId) {
            if (payload.caseId === "case-sprint") {
              document.querySelector("#section-client-contact")?.scrollIntoView({ behavior: "smooth" });
            } else {
              cur.setSelectedCaseId(payload.caseId);
            }
          } else if (cur.persona === "developer" && typeof payload.archNodeIndex === "number") {
            cur.setDevFocusedArchNode(payload.archNodeIndex);
          } else if (cur.persona === "casual") {
            cur.setSelectedStoryId(payload.partId);
          }
        },
        onContextLost: (reason) => triggerWebGLFallback(reason),
      });
      engineRef.current = engine;

      // Sync active theme & selection immediately when opting into 3D from FALLBACK_2D
      const cur = callbacksRef.current;
      engine.setTheme(cur.activeTheme);
      engine.setPAState(cur.paState);
      if (cur.persona === "client") {
        engine.setSelectedPartFromUI(cur.selectedCaseId, false);
      } else if (cur.persona === "developer") {
        engine.setSelectedPartFromUI(`node-${cur.devFocusedArchNode}`, false);
      } else if (cur.persona === "casual") {
        engine.setSelectedPartFromUI(cur.selectedStoryId, false);
      }
    } catch (err) {
      console.warn("[useSceneEngine] Failed to initialize WebGL:", err);
      triggerWebGLFallback("WEBGL_INIT_FAILED");
      return;
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [stage === "FALLBACK_2D", canvasRef, stageLayerRef, hoverTagRef, markSceneReady, triggerWebGLFallback]);

  useEffect(() => {
    engineRef.current?.setTheme(activeTheme);
  }, [activeTheme]);

  useEffect(() => {
    engineRef.current?.setPAState(paState);
  }, [paState]);

  useEffect(() => {
    engineRef.current?.setGatePreview(hoveredGatePersona);
  }, [hoveredGatePersona]);

  useEffect(() => {
    engineRef.current?.setHoveredPartFromUI(hoveredPartId);
  }, [hoveredPartId]);

  useEffect(() => {
    if (persona === "client") {
      engineRef.current?.setSelectedPartFromUI(selectedCaseId, true);
    } else if (persona === "developer") {
      engineRef.current?.setSelectedPartFromUI(`node-${devFocusedArchNode}`, true);
    } else if (persona === "casual") {
      engineRef.current?.setSelectedPartFromUI(selectedStoryId, true);
    }
  }, [persona, selectedCaseId, devFocusedArchNode, selectedStoryId]);
}
