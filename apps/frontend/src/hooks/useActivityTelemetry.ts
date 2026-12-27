import { useEffect, useRef } from "react";
import { ActivityTelemetryEngine } from "../services/telemetry-engine.js";
import { useAppStore } from "../store/app-store.js";
import type { ProactiveNudge } from "../types/portfolio.js";

interface TelemetryHookOptions {
  isPAOpen: boolean;
  isSubmitting: boolean;
  isMuted: boolean;
  isTypingInputRef: React.MutableRefObject<boolean>;
  onProactiveNudge: (nudge: ProactiveNudge) => void;
}

export function useActivityTelemetry(options: TelemetryHookOptions): void {
  const { persona, stage, setActiveSectionId } = useAppStore();
  const optionsRef = useRef(options);
  optionsRef.current = options;

  useEffect(() => {
    if (!persona || stage === "GATE" || stage === "BOOTING" || stage === "TRANSITIONING") {
      return;
    }

    // Small delay ensures newly mounted persona view DOM sections are attached before observing
    let engine: ActivityTelemetryEngine | null = null;
    const mountTimer = window.setTimeout(() => {
      engine = new ActivityTelemetryEngine(persona, {
        onSectionChange: (sectionId) => setActiveSectionId(sectionId),
        onProactiveNudge: (nudge) => optionsRef.current.onProactiveNudge(nudge),
        canInterrupt: () => {
          const curr = optionsRef.current;
          return !curr.isMuted && !curr.isPAOpen && !curr.isSubmitting && !curr.isTypingInputRef.current;
        },
      });
    }, 280);

    return () => {
      window.clearTimeout(mountTimer);
      engine?.dispose();
    };
  }, [persona, stage, setActiveSectionId]);
}
