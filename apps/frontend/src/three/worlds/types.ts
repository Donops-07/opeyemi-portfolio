import type * as THREE from "three";
import type { ClientPersona } from "../../types/portfolio.js";

export type CenterpiecePhase = "hero" | "exploded" | "dock" | "footer";

export interface CenterpieceLayoutState {
  phase: CenterpiecePhase;
  /** 0 = cleanly assembled, 1 = fully exploded into drifting parallax pieces */
  explodeFactor: number;
  /** Normalized screen target (-1..1) where the centerpiece should anchor */
  targetNdcX: number;
  targetNdcY: number;
  /** Desired scale multiplier (adapts to hero / dock / mobile) */
  scale: number;
  /** Target Y yaw angle (rotates opposite on footer finale!) */
  yaw: number;
}

export interface InteractiveWorldScene {
  mount(parent: THREE.Group): void;
  update(elapsedSec: number, deltaSec: number, layout: CenterpieceLayoutState, isMobile: boolean): void;
  getInteractables(): THREE.Object3D[];
  setHoveredPart(partId: string | null): void;
  setSelectedPart(partId: string | null): void;
  triggerPartBounce(partId: string): void;
  setGatePreview?(persona: ClientPersona | null): void;
  dispose(): void;
}
