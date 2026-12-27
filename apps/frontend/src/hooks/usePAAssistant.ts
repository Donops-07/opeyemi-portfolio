import { useCallback, useEffect, useRef, useState } from "react";
import { PERSONA_THEMES } from "../data/themes.js";
import { paService } from "../services/pa-service.js";
import { useAppStore } from "../store/app-store.js";
import type { ChatMessage, ClientPersona, ProactiveNudge } from "../types/portfolio.js";

function formatNow(): string {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function buildInitialMessages(persona: ClientPersona): ChatMessage[] {
  const cfg = PERSONA_THEMES[persona];
  return [
    {
      id: `greeting-${persona}`,
      sender: "pa",
      text: cfg.paGreeting,
      timestamp: "Online",
      tier: "L1",
      suggestedReplies: cfg.paStarterPrompts,
    },
  ];
}

export interface UsePAAssistantReturn {
  messages: readonly ChatMessage[];
  isSubmitting: boolean;
  errorBanner: string | null;
  rateLimitSeconds: number;
  activeNudge: ProactiveNudge | null;
  isMuted: boolean;
  isTypingInputRef: React.MutableRefObject<boolean>;
  sendMessage: (query: string) => Promise<void>;
  dismissNudge: () => void;
  toggleMute: () => void;
  pushProactiveNudge: (nudge: ProactiveNudge) => void;
  clearError: () => void;
}

export function usePAAssistant(): UsePAAssistantReturn {
  const {
    persona,
    setPAState,
    setActiveSectionId,
    setDevFocusedArchNode,
    setIsPAOpen,
  } = useAppStore();

  const [threads, setThreads] = useState<Record<ClientPersona, ChatMessage[]>>(() => ({
    client: buildInitialMessages("client"),
    developer: buildInitialMessages("developer"),
    casual: buildInitialMessages("casual"),
  }));

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [rateLimitSeconds, setRateLimitSeconds] = useState(0);
  const [activeNudge, setActiveNudge] = useState<ProactiveNudge | null>(null);
  const [isMuted, setIsMuted] = useState(false);

  const isTypingInputRef = useRef(false);
  const queryEpochRef = useRef(0);
  const speakingTimerRef = useRef<number | null>(null);

  // Warm up PoW session ticket quietly in the background once mounted
  useEffect(() => {
    void paService.ensureSessionTicket();
  }, []);

  // Reset active nudge and transient errors whenever persona changes
  useEffect(() => {
    queryEpochRef.current += 1;
    setActiveNudge(null);
    setErrorBanner(null);
    setIsSubmitting(false);
  }, [persona]);

  // Countdown timer for 429 rate-limit recovery indicator
  useEffect(() => {
    if (rateLimitSeconds <= 0) return;
    const id = window.setInterval(() => {
      setRateLimitSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [rateLimitSeconds]);

  useEffect(() => {
    return () => {
      if (speakingTimerRef.current !== null) {
        window.clearTimeout(speakingTimerRef.current);
      }
    };
  }, []);

  const navigateToSelector = useCallback(
    (selector?: string, focusArchNodeIndex?: number) => {
      if (typeof focusArchNodeIndex === "number" && persona === "developer") {
        setDevFocusedArchNode(focusArchNodeIndex);
      }
      if (!selector) return;
      const targetEl = document.querySelector<HTMLElement>(selector);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
        if (targetEl.id) {
          setActiveSectionId(targetEl.id);
        }
        targetEl.classList.add("pa-spotlight-pulse");
        window.setTimeout(() => {
          targetEl.classList.remove("pa-spotlight-pulse");
        }, 2400);
      }
    },
    [persona, setActiveSectionId, setDevFocusedArchNode]
  );

  const sendMessage = useCallback(
    async (rawQuery: string) => {
      if (!persona || isSubmitting) return;
      const trimmed = rawQuery.trim();
      if (!trimmed) return;

      const activePersona = persona;
      queryEpochRef.current += 1;
      const myEpoch = queryEpochRef.current;

      setActiveNudge(null);
      setErrorBanner(null);
      setIsSubmitting(true);
      setIsPAOpen(true);
      setPAState("THINKING");

      const userMsg: ChatMessage = {
        id: `usr-${myEpoch}-${Date.now()}`,
        sender: "user",
        text: trimmed,
        timestamp: formatNow(),
      };

      setThreads((prev) => ({
        ...prev,
        [activePersona]: [...prev[activePersona], userMsg],
      }));

      try {
        const result = await paService.ask(trimmed, activePersona, window.location.pathname);

        // Discard stale response if user switched persona or fired a newer query
        if (queryEpochRef.current !== myEpoch) return;

        if (result.errorBanner) {
          setErrorBanner(result.errorBanner);
        }
        if (result.rateLimitRetrySec) {
          setRateLimitSeconds(result.rateLimitRetrySec);
        }

        const paMsg: ChatMessage = {
          id: `pa-${myEpoch}-${Date.now()}`,
          sender: "pa",
          text: result.dialogue,
          timestamp: formatNow(),
          tier: result.tier,
          suggestedReplies: result.suggestedReplies,
        };

        setThreads((prev) => ({
          ...prev,
          [activePersona]: [...prev[activePersona], paMsg],
        }));

        if (result.tier === "FALLBACK") {
          setPAState("DEGRADED");
        } else if (result.targetSelector) {
          setPAState("GUIDING");
          navigateToSelector(result.targetSelector, result.focusArchNodeIndex);
        } else {
          setPAState("SPEAKING");
        }

        if (speakingTimerRef.current !== null) {
          window.clearTimeout(speakingTimerRef.current);
        }
        speakingTimerRef.current = window.setTimeout(() => {
          setPAState("IDLE");
        }, 2600);
      } finally {
        if (queryEpochRef.current === myEpoch) {
          setIsSubmitting(false);
        }
      }
    },
    [persona, isSubmitting, setIsPAOpen, setPAState, navigateToSelector]
  );

  const pushProactiveNudge = useCallback(
    (nudge: ProactiveNudge) => {
      if (isMuted || isSubmitting || isTypingInputRef.current) return;
      setActiveNudge(nudge);
      setPAState("PROMPTING");
      if (speakingTimerRef.current !== null) {
        window.clearTimeout(speakingTimerRef.current);
      }
      speakingTimerRef.current = window.setTimeout(() => {
        setPAState("IDLE");
      }, 3200);
    },
    [isMuted, isSubmitting, setPAState]
  );

  const dismissNudge = useCallback(() => {
    setActiveNudge(null);
    setPAState("IDLE");
  }, [setPAState]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      if (next) setActiveNudge(null);
      return next;
    });
  }, []);

  const clearError = useCallback(() => {
    setErrorBanner(null);
  }, []);

  return {
    messages: persona ? threads[persona] : [],
    isSubmitting,
    errorBanner,
    rateLimitSeconds,
    activeNudge,
    isMuted,
    isTypingInputRef,
    sendMessage,
    dismissNudge,
    toggleMute,
    pushProactiveNudge,
    clearError,
  };
}
