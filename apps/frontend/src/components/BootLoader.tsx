import React, { useEffect, useState } from "react";

interface BootLoaderProps {
  visible: boolean;
}

const STEPS = [0, 12, 27, 45, 64, 82, 95, 100];

/**
 * Tactile stepped boot veil inspired by hardware/editorial loaders:
 * snaps cleanly through stepped percentages and dissolves without sluggish spinners.
 */
export const BootLoader: React.FC<BootLoaderProps> = ({ visible }) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [isLeaving, setIsLeaving] = useState(false);
  const [mounted, setMounted] = useState(visible);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      setIsLeaving(false);
      const id = window.setInterval(() => {
        setStepIdx((prev) => (prev < STEPS.length - 1 ? prev + 1 : prev));
      }, 85);
      return () => window.clearInterval(id);
    } else if (mounted) {
      setStepIdx(STEPS.length - 1);
      setIsLeaving(true);
      const timer = window.setTimeout(() => setMounted(false), 320);
      return () => window.clearTimeout(timer);
    }
  }, [visible, mounted]);

  if (!mounted) return null;

  const pct = STEPS[stepIdx] ?? 100;

  return (
    <div
      className={`boot-veil ${isLeaving ? "is-dissolving" : ""}`}
      role="status"
      aria-live="polite"
      aria-label="Loading 3D portfolio"
    >
      <div className="boot-inner">
        <div className="boot-meta mono">
          <span>OOA // THREE.JS PORTFOLIO v3.0</span>
          <span>OSOGBO · LAGOS · NG</span>
        </div>

        <div className="boot-counter">{String(pct).padStart(2, "0")}%</div>

        <div className="boot-bar-shell" aria-hidden="true">
          <div className="boot-bar-fill" style={{ width: `${pct}%` }} />
        </div>

        <p className="boot-caption mono">loading: procedural 3d hardware &rarr; zero-trust gateway</p>
      </div>
    </div>
  );
};
