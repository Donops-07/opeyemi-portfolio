import React from "react";
import { AppStoreProvider, useAppStore } from "./store/app-store.js";
import { usePAAssistant } from "./hooks/usePAAssistant.js";
import { useActivityTelemetry } from "./hooks/useActivityTelemetry.js";
import { ErrorBoundary } from "./components/ErrorBoundary.js";
import { BootLoader } from "./components/BootLoader.js";
import { StageCanvas } from "./components/StageCanvas.js";
import { PersonaMorphNav } from "./components/PersonaMorphNav.js";
import { PAInterface } from "./components/PAInterface.js";
import { ClientView } from "./components/views/ClientView.js";
import { DeveloperView } from "./components/views/DeveloperView.js";
import { CasualView } from "./components/views/CasualView.js";

const PortfolioWorkspace: React.FC = () => {
  const { stage, persona, isTransitioning, isPAOpen } = useAppStore();
  const assistant = usePAAssistant();

  useActivityTelemetry({
    isPAOpen,
    isSubmitting: assistant.isSubmitting,
    isMuted: assistant.isMuted,
    isTypingInputRef: assistant.isTypingInputRef,
    onProactiveNudge: assistant.pushProactiveNudge,
  });

  const handleAskFromView = (prompt: string) => {
    void assistant.sendMessage(prompt);
  };

  return (
    <div className={`app-root theme-${persona ?? "gate"} ${isTransitioning ? "is-transitioning" : ""}`}>
      {/* Transparent Z-Index-Layered Three.js Stage (Foreground when assembled, Soft-Blurred behind reading) */}
      <StageCanvas />

      {/* Stepped Hardware Boot Loader */}
      <BootLoader visible={stage === "BOOTING"} />

      {/* Landing Gate 3 Triggers -> Morphs to Far-Left Rail (Desktop) / Far-Bottom App Dock (Mobile) */}
      <PersonaMorphNav />

      {/* Exclusive Full-Page Light <-> Dark Editorial Experience */}
      {persona !== null && (
        <div className={`workspace-shell ${isTransitioning ? "is-swapping" : ""}`}>
          {persona === "client" && <ClientView onAskPA={handleAskFromView} />}
          {persona === "developer" && <DeveloperView onAskPA={handleAskFromView} />}
          {persona === "casual" && <CasualView onAskPA={handleAskFromView} />}
        </div>
      )}

      {/* Native OS-Window PA Interface (Adapts completely to active theme) */}
      <PAInterface assistant={assistant} />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <AppStoreProvider>
        <PortfolioWorkspace />
      </AppStoreProvider>
    </ErrorBoundary>
  );
};
