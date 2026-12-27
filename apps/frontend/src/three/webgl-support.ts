export const FORCE_3D_STORAGE_KEY = "opeyemi_3d_override";

export interface WebGLCapability {
  supported: boolean;
  hardwareSupported: boolean;
  prefersReducedMotion: boolean;
  userForced3D: boolean;
  reason?: string;
}

/**
 * Defensive hardware & user-preference probe before instantiating WebGLRenderer.
 * Never throws; supports explicit user opt-in override when prefers-reduced-motion is set.
 */
export function probeWebGLCapability(): WebGLCapability {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return {
      supported: false,
      hardwareSupported: false,
      prefersReducedMotion: false,
      userForced3D: false,
      reason: "SSR_ENVIRONMENT",
    };
  }

  const prefersReducedMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let hardwareSupported = false;
  try {
    const testCanvas = document.createElement("canvas");
    const gl =
      testCanvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ||
      testCanvas.getContext("webgl", { failIfMajorPerformanceCaveat: false });

    if (gl) {
      hardwareSupported = true;
      const loseExt = gl.getExtension("WEBGL_lose_context");
      if (loseExt) {
        loseExt.loseContext();
      }
    }
  } catch {
    hardwareSupported = false;
  }

  let userForced3D = false;
  try {
    userForced3D = localStorage.getItem(FORCE_3D_STORAGE_KEY) === "force_3d";
  } catch {
    userForced3D = false;
  }

  if (userForced3D && hardwareSupported) {
    return {
      supported: true,
      hardwareSupported: true,
      prefersReducedMotion,
      userForced3D: true,
    };
  }

  if (prefersReducedMotion) {
    return {
      supported: false,
      hardwareSupported,
      prefersReducedMotion: true,
      userForced3D: false,
      reason: "REDUCED_MOTION_PREFERENCE",
    };
  }

  if (!hardwareSupported) {
    return {
      supported: false,
      hardwareSupported: false,
      prefersReducedMotion: false,
      userForced3D: false,
      reason: "WEBGL_UNAVAILABLE",
    };
  }

  return {
    supported: true,
    hardwareSupported: true,
    prefersReducedMotion: false,
    userForced3D: false,
  };
}
