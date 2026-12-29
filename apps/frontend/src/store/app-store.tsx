import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  normalizeClientPersona,
  type AppStage,
  type ClientPersona,
  type PAState,
  type ThemeId,
} from "../types/portfolio.js";
import { PERSONA_THEMES } from "../data/themes.js";
import { paService } from "../services/pa-service.js";
import { soundEngine } from "../services/sound-engine.js";
import { FORCE_3D_STORAGE_KEY, probeWebGLCapability } from "../three/webgl-support.js";

const STORAGE_KEY = "opeyemi_3d_persona";
const TRANSITION_DURATION_MS = 380;

interface AppState {
  stage: AppStage;
  persona: ClientPersona | null;
  activeTheme: ThemeId;
  activeSectionId: string;
  paState: PAState;
  isPAOpen: boolean;
  isTransitioning: boolean;
  isSoundMuted: boolean;
  hoveredGatePersona: ClientPersona | null;
  /** Bidirectional 3D ↔ HTML synced hover & selection IDs */
  hoveredPartId: string | null;
  selectedCaseId: string;
  devFocusedArchNode: number;
  selectedStoryId: string;
  canEnable3D: boolean;
  webglFallbackReason: string | null;
  transitionEpoch: number;
}

interface AppStoreValue extends AppState {
  selectPersona: (persona: ClientPersona) => void;
  openLandingGate: () => void;
  setActiveSectionId: (sectionId: string) => void;
  setPAState: (state: PAState) => void;
  setIsPAOpen: (open: boolean) => void;
  togglePAOpen: () => void;
  toggleSoundMuted: () => void;
  setHoveredGatePersona: (persona: ClientPersona | null) => void;
  setHoveredPartId: (partId: string | null) => void;
  setSelectedCaseId: (caseId: string) => void;
  setDevFocusedArchNode: (index: number) => void;
  setSelectedStoryId: (storyId: string) => void;
  markSceneReady: () => void;
  triggerWebGLFallback: (reason: string) => void;
  enable3DMode: () => void;
}

const AppStoreContext = createContext<AppStoreValue | null>(null);

function resolveInitialPersona(): ClientPersona | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = normalizeClientPersona(params.get("persona") || params.get("view"));
    if (fromUrl) {
      localStorage.setItem(STORAGE_KEY, fromUrl);
      return fromUrl;
    }
    return normalizeClientPersona(localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

function syncUrl(persona: ClientPersona | null, replace = false): void {
  try {
    const url = new URL(window.location.href);
    url.pathname = "/";
    url.searchParams.delete("view");
    if (persona) {
      url.searchParams.set("persona", persona);
      if (persona !== "developer") {
        url.searchParams.delete("project");
      }
    } else {
      url.searchParams.delete("persona");
      url.searchParams.delete("project");
    }
    if (replace) {
      window.history.replaceState({ persona }, "", url.toString());
    } else {
      window.history.pushState({ persona }, "", url.toString());
    }
  } catch {
    // Ignore history API restrictions
  }
}

function syncDocumentTheme(theme: ThemeId, stage: AppStage): void {
  const root = document.documentElement;
  root.setAttribute("data-theme", theme);
  root.setAttribute("data-stage", stage.toLowerCase());

  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.appendChild(meta);
  }
  const colorMap: Record<ThemeId, string> = {
    gate: "#0D0E10",
    client: "#F5EFE4",
    developer: "#0B0C0E",
    casual: "#FAF3E0",
  };
  meta.content = colorMap[theme];
}

export const AppStoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialCapability = useMemo(() => probeWebGLCapability(), []);
  const initialPersona = useMemo(() => resolveInitialPersona(), []);

  const [state, setState] = useState<AppState>(() => {
    const fallback = !initialCapability.supported;
    const initialSection = initialPersona
      ? PERSONA_THEMES[initialPersona].waypoints[0]?.id ?? ""
      : "";

    return {
      stage: fallback ? "FALLBACK_2D" : "BOOTING",
      persona: initialPersona,
      activeTheme: initialPersona ?? "gate",
      activeSectionId: initialSection,
      paState: initialPersona ? "IDLE" : "PATROLLING",
      isPAOpen: false,
      isTransitioning: false,
      isSoundMuted: false,
      hoveredGatePersona: null,
      hoveredPartId: null,
      selectedCaseId: "case-scrapzero",
      devFocusedArchNode: 0,
      selectedStoryId: "story-origins",
      canEnable3D: initialCapability.hardwareSupported,
      webglFallbackReason: fallback ? initialCapability.reason ?? "WEBGL_UNAVAILABLE" : null,
      transitionEpoch: 0,
    };
  });

  const transitionLockRef = useRef(false);
  const transitionTimerRef = useRef<number | null>(null);
  const epochRef = useRef(0);

  useEffect(() => {
    syncDocumentTheme(state.activeTheme, state.stage);
  }, [state.activeTheme, state.stage]);

  // Normalize stale non-root pathnames (e.g. SPA fallback from a missing asset) back to "/"
  useEffect(() => {
    if (window.location.pathname !== "/") {
      syncUrl(state.persona, true);
    }
    // Run once on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Safety boot fallback so user never waits > 2.2s
  useEffect(() => {
    if (state.stage !== "BOOTING") return;
    const guardTimer = window.setTimeout(() => {
      setState((prev) =>
        prev.stage === "BOOTING" ? { ...prev, stage: prev.persona ? "ACTIVE" : "GATE" } : prev
      );
    }, 2200);
    return () => window.clearTimeout(guardTimer);
  }, [state.stage]);

  useEffect(() => {
    const onPopState = () => {
      const params = new URLSearchParams(window.location.search);
      const urlPersona = normalizeClientPersona(params.get("persona") || params.get("view"));
      paService.abortActiveQuery();

      setState((prev) => ({
        ...prev,
        persona: urlPersona,
        activeTheme: urlPersona ?? "gate",
        stage: prev.stage === "FALLBACK_2D" ? "FALLBACK_2D" : urlPersona ? "ACTIVE" : "GATE",
        activeSectionId: urlPersona ? PERSONA_THEMES[urlPersona].waypoints[0]?.id ?? "" : "",
        isTransitioning: false,
        hoveredGatePersona: null,
        hoveredPartId: null,
        paState: urlPersona ? "IDLE" : "PATROLLING",
      }));
    };

    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current);
      }
    };
  }, []);

  const markSceneReady = useCallback(() => {
    // Brief crisp stepped-boot finish (~180ms) before tile dissolve
    window.setTimeout(() => {
      setState((prev) =>
        prev.stage === "BOOTING" ? { ...prev, stage: prev.persona ? "ACTIVE" : "GATE" } : prev
      );
    }, 180);
  }, []);

  const triggerWebGLFallback = useCallback((reason: string) => {
    setState((prev) => ({
      ...prev,
      stage: "FALLBACK_2D",
      canEnable3D: false,
      webglFallbackReason: reason,
      isTransitioning: false,
    }));
  }, []);

  const enable3DMode = useCallback(() => {
    try {
      localStorage.setItem(FORCE_3D_STORAGE_KEY, "force_3d");
    } catch {
      // Ignore private browsing storage restrictions
    }
    setState((prev) => {
      if (!prev.canEnable3D) return prev;
      return {
        ...prev,
        stage: "BOOTING",
        webglFallbackReason: null,
        isTransitioning: false,
      };
    });
  }, []);

  const selectPersona = useCallback((nextPersona: ClientPersona) => {
    if (transitionLockRef.current) return;
    soundEngine.playMorphConfirm();

    setState((prev) => {
      if (prev.persona === nextPersona && prev.stage !== "GATE" && prev.stage !== "BOOTING") {
        return prev;
      }

      transitionLockRef.current = true;
      epochRef.current += 1;
      const myEpoch = epochRef.current;

      paService.abortActiveQuery();
      try {
        localStorage.setItem(STORAGE_KEY, nextPersona);
      } catch {
        // Ignore private browsing storage error
      }
      syncUrl(nextPersona, false);

      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current);
      }

      const isFallback = prev.stage === "FALLBACK_2D";
      const firstWaypoint = PERSONA_THEMES[nextPersona].waypoints[0]?.id ?? "";

      transitionTimerRef.current = window.setTimeout(() => {
        if (epochRef.current !== myEpoch) return;
        transitionLockRef.current = false;
        setState((curr) => ({
          ...curr,
          stage: isFallback ? "FALLBACK_2D" : "ACTIVE",
          isTransitioning: false,
          paState: "IDLE",
        }));
        window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
      }, isFallback ? 100 : TRANSITION_DURATION_MS);

      return {
        ...prev,
        persona: nextPersona,
        activeTheme: nextPersona,
        activeSectionId: firstWaypoint,
        stage: isFallback ? "FALLBACK_2D" : "TRANSITIONING",
        isTransitioning: true,
        hoveredGatePersona: null,
        hoveredPartId: null,
        devFocusedArchNode: 0,
        selectedCaseId: "case-scrapzero",
        selectedStoryId: "story-origins",
        paState: "GUIDING",
        transitionEpoch: myEpoch,
      };
    });
  }, []);

  const openLandingGate = useCallback(() => {
    if (transitionLockRef.current) return;
    soundEngine.playMorphConfirm();
    transitionLockRef.current = true;
    epochRef.current += 1;
    const myEpoch = epochRef.current;

    paService.abortActiveQuery();
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    syncUrl(null, false);

    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current);
    }

    setState((prev) => {
      const isFallback = prev.stage === "FALLBACK_2D";
      transitionTimerRef.current = window.setTimeout(() => {
        if (epochRef.current !== myEpoch) return;
        transitionLockRef.current = false;
        setState((curr) => ({
          ...curr,
          stage: isFallback ? "FALLBACK_2D" : "GATE",
          isTransitioning: false,
          paState: "PATROLLING",
        }));
      }, isFallback ? 80 : 280);

      return {
        ...prev,
        persona: null,
        activeTheme: "gate",
        activeSectionId: "",
        isPAOpen: false,
        stage: isFallback ? "FALLBACK_2D" : "TRANSITIONING",
        isTransitioning: true,
        hoveredGatePersona: null,
        hoveredPartId: null,
        paState: "PATROLLING",
        transitionEpoch: myEpoch,
      };
    });
  }, []);

  const toggleSoundMuted = useCallback(() => {
    setState((prev) => {
      const next = !prev.isSoundMuted;
      soundEngine.setMuted(next);
      return { ...prev, isSoundMuted: next };
    });
  }, []);

  const setActiveSectionId = useCallback((sectionId: string) => {
    setState((prev) => (prev.activeSectionId === sectionId ? prev : { ...prev, activeSectionId: sectionId }));
  }, []);

  const setPAState = useCallback((paState: PAState) => {
    setState((prev) => (prev.paState === paState ? prev : { ...prev, paState }));
  }, []);

  const setIsPAOpen = useCallback((isPAOpen: boolean) => {
    setState((prev) => ({ ...prev, isPAOpen }));
  }, []);

  const togglePAOpen = useCallback(() => {
    setState((prev) => ({ ...prev, isPAOpen: !prev.isPAOpen }));
  }, []);

  const setHoveredGatePersona = useCallback((hoveredGatePersona: ClientPersona | null) => {
    setState((prev) =>
      prev.hoveredGatePersona === hoveredGatePersona ? prev : { ...prev, hoveredGatePersona }
    );
  }, []);

  const setHoveredPartId = useCallback((hoveredPartId: string | null) => {
    setState((prev) => (prev.hoveredPartId === hoveredPartId ? prev : { ...prev, hoveredPartId }));
  }, []);

  const setSelectedCaseId = useCallback((selectedCaseId: string) => {
    setState((prev) => (prev.selectedCaseId === selectedCaseId ? prev : { ...prev, selectedCaseId }));
  }, []);

  const setDevFocusedArchNode = useCallback((devFocusedArchNode: number) => {
    setState((prev) =>
      prev.devFocusedArchNode === devFocusedArchNode ? prev : { ...prev, devFocusedArchNode }
    );
  }, []);

  const setSelectedStoryId = useCallback((selectedStoryId: string) => {
    setState((prev) => (prev.selectedStoryId === selectedStoryId ? prev : { ...prev, selectedStoryId }));
  }, []);

  const value = useMemo<AppStoreValue>(
    () => ({
      ...state,
      selectPersona,
      openLandingGate,
      setActiveSectionId,
      setPAState,
      setIsPAOpen,
      togglePAOpen,
      toggleSoundMuted,
      setHoveredGatePersona,
      setHoveredPartId,
      setSelectedCaseId,
      setDevFocusedArchNode,
      setSelectedStoryId,
      markSceneReady,
      triggerWebGLFallback,
      enable3DMode,
    }),
    [
      state,
      selectPersona,
      openLandingGate,
      setActiveSectionId,
      setPAState,
      setIsPAOpen,
      togglePAOpen,
      toggleSoundMuted,
      setHoveredGatePersona,
      setHoveredPartId,
      setSelectedCaseId,
      setDevFocusedArchNode,
      setSelectedStoryId,
      markSceneReady,
      triggerWebGLFallback,
      enable3DMode,
    ]
  );

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>;
};

export function useAppStore(): AppStoreValue {
  const ctx = useContext(AppStoreContext);
  if (!ctx) {
    throw new Error("useAppStore must be used inside <AppStoreProvider>");
  }
  return ctx;
}
