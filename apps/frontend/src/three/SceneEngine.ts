import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { ClientPersona, PAState, ThemeId } from "../types/portfolio.js";
import { soundEngine } from "../services/sound-engine.js";
import { CameraRig } from "./CameraRig.js";
import { PAActor } from "./PAActor.js";
import { disposeObject3D } from "./dispose.js";
import type { CenterpieceLayoutState, InteractiveWorldScene } from "./worlds/types.js";
import { GateWorld } from "./worlds/GateWorld.js";
import { ClientWorld } from "./worlds/ClientWorld.js";
import { DeveloperWorld } from "./worlds/DeveloperWorld.js";
import { CasualWorld } from "./worlds/CasualWorld.js";

export interface ScenePartSelectPayload {
  partId: string;
  caseId?: string;
  archNodeIndex?: number;
}

export interface SceneEngineCallbacks {
  onReady: () => void;
  onPAClick: () => void;
  onHoverPart: (partId: string | null) => void;
  onSelectPart: (payload: ScenePartSelectPayload) => void;
  onContextLost: (reason: string) => void;
}

/**
 * Transparent, Z-Index-Layered, Depth-of-Field Three.js Engine.
 * - Single WebGLRenderer (alpha: true, DPR <= 1.85) + PMREM RoomEnvironment IBL reflections.
 * - Dynamically anchors the 3D centerpiece to DOM [data-three-anchor="hero|dock|footer"] boxes:
 *   Assembled & foreground (z-index: 6, sharp) inside anchors;
 *   Exploded & soft-blurred (z-index: 1, blur(3.2px)) while reading between sections.
 * - Zero React setState inside requestAnimationFrame.
 */
export class SceneEngine {
  private readonly canvas: HTMLCanvasElement;
  private readonly stageLayerEl: HTMLElement | null;
  private readonly hoverTagEl: HTMLElement | null;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly cameraRig: CameraRig;
  private readonly paActor: PAActor;
  private readonly worldRoot: THREE.Group;
  private readonly pmremGenerator: THREE.PMREMGenerator;
  private readonly envRT: THREE.WebGLRenderTarget;

  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNdc = new THREE.Vector2();
  private readonly callbacks: SceneEngineCallbacks;

  private activeTheme: ThemeId = "gate";
  private activeWorld: InteractiveWorldScene | null = null;
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private elapsedSec = 0;
  private isDisposed = false;
  private isPaused = false;
  private isMobile = false;
  private contextLostTimer: number | null = null;

  private lastHoveredId: string | null = null;
  private lastLayerFront = true;
  private scrollRafId: number | null = null;
  private settleTimerId: number | null = null;

  private readonly layoutState: CenterpieceLayoutState = {
    phase: "hero",
    explodeFactor: 0,
    targetNdcX: 0.36,
    targetNdcY: -0.05,
    scale: 1,
    yaw: -0.34,
  };

  constructor(
    canvas: HTMLCanvasElement,
    stageLayerEl: HTMLElement | null,
    hoverTagEl: HTMLElement | null,
    callbacks: SceneEngineCallbacks
  ) {
    this.canvas = canvas;
    this.stageLayerEl = stageLayerEl;
    this.hoverTagEl = hoverTagEl;
    this.callbacks = callbacks;

    const width = Math.max(1, window.innerWidth);
    const height = Math.max(1, window.innerHeight);
    this.isMobile = width < 768;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.85));
    this.renderer.setSize(width, height, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;

    this.scene = new THREE.Scene();

    // Procedural Studio IBL Reflections so brushed brass, ceramic, and hardware gleam naturally
    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envRT = this.pmremGenerator.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envRT.texture;
    roomEnv.dispose();

    this.cameraRig = new CameraRig(width, height);
    this.cameraRig.setTarget([0, 0.25, 8.6], [0, 0, 0]);

    // Grounded 3-Point Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x2a2722, 1.15);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.55);
    keyLight.position.set(4.5, 9, 11);
    const rimLight = new THREE.DirectionalLight(0xfff4d6, 0.65);
    rimLight.position.set(-7, -2, 7);
    this.scene.add(hemiLight, keyLight, rimLight);

    this.worldRoot = new THREE.Group();
    this.worldRoot.name = "WorldRoot";
    this.scene.add(this.worldRoot);

    this.paActor = new PAActor();
    this.scene.add(this.paActor.root);

    this.mountWorld("gate");
    this.bindEvents();
    this.startLoop();

    requestAnimationFrame(() => {
      if (!this.isDisposed) {
        this.callbacks.onReady();
      }
    });
  }

  private createWorld(theme: ThemeId): InteractiveWorldScene {
    switch (theme) {
      case "client":
        return new ClientWorld();
      case "developer":
        return new DeveloperWorld();
      case "casual":
        return new CasualWorld();
      case "gate":
      default:
        return new GateWorld();
    }
  }

  public setTheme(theme: ThemeId): void {
    if (this.isDisposed) return;
    if (this.activeTheme === theme && this.activeWorld) return;
    this.activeTheme = theme;
    this.mountWorld(theme);
  }

  private mountWorld(theme: ThemeId): void {
    if (this.activeWorld) {
      this.activeWorld.dispose();
      this.activeWorld = null;
    }
    disposeObject3D(this.worldRoot);
    this.scene.add(this.worldRoot);

    const nextWorld = this.createWorld(theme);
    nextWorld.mount(this.worldRoot);
    this.activeWorld = nextWorld;

    this.paActor.applyTheme(theme);
    // Show the sculptural Don Ops orb strictly on the Landing Gate so it never overlaps text on content views.
    this.paActor.root.visible = theme === "gate";
    this.hideHoverTag();
    this.lastHoveredId = null;
    this.syncSafeInsets();
    this.evaluateScrollAnchors();

    if (this.settleTimerId !== null) {
      window.clearTimeout(this.settleTimerId);
    }
    this.settleTimerId = window.setTimeout(() => {
      if (!this.isDisposed) {
        this.evaluateScrollAnchors();
      }
    }, 150);
  }

  public setPAState(state: PAState): void {
    if (this.isDisposed) return;
    this.paActor.setState(state);
  }

  public setGatePreview(persona: ClientPersona | null): void {
    if (this.isDisposed || this.activeTheme !== "gate") return;
    this.paActor.setGatePreview(persona);
    this.activeWorld?.setGatePreview?.(persona);
  }

  public setHoveredPartFromUI(partId: string | null): void {
    if (this.isDisposed) return;
    this.activeWorld?.setHoveredPart(partId);
  }

  public setSelectedPartFromUI(partId: string | null, shouldBounce = false): void {
    if (this.isDisposed) return;
    this.activeWorld?.setSelectedPart(partId);
    if (partId && shouldBounce) {
      this.activeWorld?.triggerPartBounce(partId);
    }
  }

  private syncSafeInsets(): void {
    const width = Math.max(1, window.innerWidth);
    const height = Math.max(1, window.innerHeight);
    this.isMobile = width < 768;

    if (this.activeTheme === "gate") {
      this.cameraRig.setSafeInset(0, 0);
    } else if (this.isMobile) {
      this.cameraRig.setSafeInset(0, 68);
    } else {
      this.cameraRig.setSafeInset(68, 0);
    }
    this.cameraRig.setViewport(width, height);
  }

  /**
   * Computes Assemble → Explode/Blur → Reassemble state directly from live DOM anchor rects.
   * Zero React setState calls!
   */
  private evaluateScrollAnchors(): void {
    if (this.activeTheme === "gate") {
      this.layoutState.phase = "hero";
      this.layoutState.explodeFactor = 0;
      this.layoutState.targetNdcX = 0;
      this.layoutState.targetNdcY = 0;
      this.layoutState.scale = 1;
      this.layoutState.yaw = 0;
      this.applyLayerDOF(true);
      return;
    }

    if (this.activeTheme === "casual") {
      this.layoutState.phase = "exploded";
      this.layoutState.explodeFactor = 1;
      this.layoutState.targetNdcX = 0;
      this.layoutState.targetNdcY = 0;
      this.layoutState.scale = 1;
      this.layoutState.yaw = 0;
      this.applyLayerDOF(false);
      return;
    }

    const vh = Math.max(1, window.innerHeight);
    const vw = Math.max(1, window.innerWidth);
    const heroEl = document.querySelector<HTMLElement>('[data-three-anchor="hero"]');
    const dockEl = document.querySelector<HTMLElement>('[data-three-anchor="dock"]');
    const footerEl = document.querySelector<HTMLElement>('[data-three-anchor="footer"]');

    const measureMatch = (el: HTMLElement | null) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return null;
      const centerY = r.top + r.height * 0.5;
      const centerX = r.left + r.width * 0.5;
      // How close centerY is to the comfortable middle band of viewport (0 = centered, 1 = offscreen)
      const distNorm = Math.abs(centerY - vh * 0.5) / (vh * 0.58);
      const visibility = THREE.MathUtils.clamp(1 - distNorm, 0, 1);
      return {
        visibility,
        ndcX: (centerX / vw) * 2 - 1,
        ndcY: -((centerY / vh) * 2 - 1),
      };
    };

    const heroM = measureMatch(heroEl);
    const dockM = measureMatch(dockEl);
    const footerM = measureMatch(footerEl);

    // Pick whichever anchor currently commands the viewport
    let bestPhase: "hero" | "dock" | "footer" | "exploded" = "exploded";
    let bestVis = 0;
    let bestNdcX = 0.25;
    let bestNdcY = 0;

    if (heroM && heroM.visibility > bestVis) {
      bestVis = heroM.visibility;
      bestPhase = "hero";
      bestNdcX = heroM.ndcX;
      bestNdcY = heroM.ndcY;
    }
    if (dockM && dockM.visibility > bestVis) {
      bestVis = dockM.visibility;
      bestPhase = "dock";
      bestNdcX = dockM.ndcX;
      bestNdcY = dockM.ndcY;
    }
    if (footerM && footerM.visibility > bestVis) {
      bestVis = footerM.visibility;
      bestPhase = "footer";
      bestNdcX = footerM.ndcX;
      bestNdcY = footerM.ndcY;
    }

    // Smooth assemble threshold: >= 0.42 visibility means crisp assembled; below explodes smoothly into bokeh
    const assembleStrength = THREE.MathUtils.smoothstep(bestVis, 0.14, 0.58);
    const explodeFactor = 1 - assembleStrength;

    this.layoutState.phase = explodeFactor > 0.55 ? "exploded" : bestPhase;
    this.layoutState.explodeFactor = explodeFactor;
    this.layoutState.targetNdcX = bestNdcX;
    this.layoutState.targetNdcY = THREE.MathUtils.clamp(bestNdcY, -0.55, 0.55);
    this.layoutState.scale =
      bestPhase === "dock" ? 0.98 : bestPhase === "footer" ? 0.86 : 1.0;
    this.layoutState.yaw =
      bestPhase === "footer" ? 0.36 : bestPhase === "dock" ? -0.24 : -0.34;

    // Layering without expensive full-viewport CSS blur on WebGL canvas
    const isForeground = explodeFactor < 0.32;
    this.applyLayerDOF(isForeground);
  }

  private applyLayerDOF(isForeground: boolean): void {
    if (!this.stageLayerEl) return;
    if (this.stageLayerEl.style.filter !== "none") {
      this.stageLayerEl.style.filter = "none";
    }
    if (isForeground !== this.lastLayerFront) {
      this.lastLayerFront = isForeground;
      this.stageLayerEl.style.zIndex = isForeground ? "6" : "1";
    }
  }

  private showHoverTag(label: string, clientX: number, clientY: number): void {
    if (!this.hoverTagEl) return;
    this.hoverTagEl.textContent = label;
    this.hoverTagEl.style.opacity = "1";
    this.hoverTagEl.style.transform = `translate3d(${Math.round(clientX + 16)}px, ${Math.round(clientY - 14)}px, 0)`;
  }

  private hideHoverTag(): void {
    if (!this.hoverTagEl) return;
    this.hoverTagEl.style.opacity = "0";
  }

  private playThemeClickSound(): void {
    if (this.activeTheme === "developer") {
      soundEngine.playMechanicalClick();
    } else if (this.activeTheme === "client") {
      soundEngine.playMetallicSnap();
    } else {
      soundEngine.playPaperFlip();
    }
  }

  private raycastInteractive(clientX: number, clientY: number): THREE.Intersection | null {
    const ndcX = (clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    const ndcY = -((clientY / Math.max(1, window.innerHeight)) * 2 - 1);
    this.pointerNdc.set(ndcX, ndcY);
    this.raycaster.setFromCamera(this.pointerNdc, this.cameraRig.camera);

    const targets: THREE.Object3D[] = [];
    if (this.paActor.root.visible) {
      targets.push(this.paActor.hitCollider);
    }
    if (this.layoutState.explodeFactor < 0.35 && this.activeWorld) {
      targets.push(...this.activeWorld.getInteractables());
    }

    const hits = this.raycaster.intersectObjects(targets, false);
    return hits.length > 0 ? hits[0] : null;
  }

  private readonly handlePointerMove = (e: PointerEvent): void => {
    if (this.isDisposed) return;
    const ndcX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    const ndcY = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
    this.cameraRig.setPointer(ndcX, ndcY);
    this.paActor.setPointer(ndcX, ndcY);

    // Do not intercept hover tag when hovering directly over interactive HTML controls
    const targetEl = e.target as HTMLElement | null;
    if (targetEl?.closest("button, a, input, textarea, [role='dialog'], nav")) {
      if (this.lastHoveredId !== null) {
        this.lastHoveredId = null;
        this.activeWorld?.setHoveredPart(null);
        this.callbacks.onHoverPart(null);
        this.hideHoverTag();
        document.body.style.cursor = "";
      }
      return;
    }

    const hit = this.raycastInteractive(e.clientX, e.clientY);
    const data = hit?.object.userData as { interactableId?: string; interactableLabel?: string } | undefined;
    const hitId = data?.interactableId ?? null;

    if (hitId && data?.interactableLabel) {
      this.showHoverTag(data.interactableLabel, e.clientX, e.clientY);
      document.body.style.cursor = "pointer";
    } else {
      this.hideHoverTag();
      document.body.style.cursor = "";
    }

    if (hitId !== this.lastHoveredId) {
      this.lastHoveredId = hitId;
      if (hitId) {
        soundEngine.playHoverTick();
      }
      const worldPartId = hitId === "pa:don-ops" ? null : hitId;
      this.activeWorld?.setHoveredPart(worldPartId);
      this.callbacks.onHoverPart(worldPartId);
    }
  };

  private readonly handlePointerDown = (e: PointerEvent): void => {
    if (this.isDisposed) return;
    const targetEl = e.target as HTMLElement | null;
    if (targetEl?.closest("button, a, input, textarea, select, form, [role='dialog'], nav")) {
      return;
    }

    const hit = this.raycastInteractive(e.clientX, e.clientY);
    if (!hit) return;

    const data = hit.object.userData as {
      isPAActor?: boolean;
      interactableId?: string;
      caseId?: string;
      archNodeIndex?: number;
    };

    if (data.isPAActor) {
      soundEngine.playMorphConfirm();
      this.callbacks.onPAClick();
      return;
    }

    if (data.interactableId) {
      this.playThemeClickSound();
      this.activeWorld?.triggerPartBounce(data.interactableId);
      this.activeWorld?.setSelectedPart(data.interactableId);
      this.paActor.triggerCuriosityHop();
      this.callbacks.onSelectPart({
        partId: data.interactableId,
        caseId: data.caseId,
        archNodeIndex: data.archNodeIndex,
      });
    }
  };

  private readonly handleScroll = (): void => {
    if (this.isDisposed || this.scrollRafId !== null) return;
    this.scrollRafId = requestAnimationFrame(() => {
      this.scrollRafId = null;
      if (!this.isDisposed) {
        this.evaluateScrollAnchors();
      }
    });
  };

  private readonly handleResize = (): void => {
    if (this.isDisposed) return;
    const width = Math.max(1, window.innerWidth);
    const height = Math.max(1, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.85));
    this.renderer.setSize(width, height, false);
    this.syncSafeInsets();
    this.evaluateScrollAnchors();
  };

  private readonly handleVisibilityChange = (): void => {
    if (this.isDisposed) return;
    if (document.hidden) {
      this.isPaused = true;
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    } else {
      this.isPaused = false;
      this.lastTimestamp = performance.now();
      this.startLoop();
    }
  };

  private readonly handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.isPaused = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.scrollRafId !== null) {
      cancelAnimationFrame(this.scrollRafId);
      this.scrollRafId = null;
    }
    if (this.settleTimerId !== null) {
      clearTimeout(this.settleTimerId);
      this.settleTimerId = null;
    }
    this.contextLostTimer = window.setTimeout(() => {
      if (!this.isDisposed && this.isPaused) {
        this.callbacks.onContextLost("WEBGL_CONTEXT_LOST");
      }
    }, 1800);
  };

  private readonly handleContextRestored = (): void => {
    if (this.isDisposed) return;
    if (this.contextLostTimer !== null) {
      clearTimeout(this.contextLostTimer);
      this.contextLostTimer = null;
    }
    this.isPaused = false;
    this.mountWorld(this.activeTheme);
    this.lastTimestamp = performance.now();
    this.startLoop();
  };

  private bindEvents(): void {
    window.addEventListener("resize", this.handleResize, { passive: true });
    window.addEventListener("scroll", this.handleScroll, { passive: true });
    window.addEventListener("pointermove", this.handlePointerMove, { passive: true });
    window.addEventListener("pointerdown", this.handlePointerDown, { passive: true });
    document.addEventListener("visibilitychange", this.handleVisibilityChange);
    this.canvas.addEventListener("webglcontextlost", this.handleContextLost, false);
    this.canvas.addEventListener("webglcontextrestored", this.handleContextRestored, false);
  }

  private startLoop(): void {
    if (this.isDisposed || this.isPaused || this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      if (this.isDisposed || this.isPaused) {
        this.rafId = null;
        return;
      }
      const deltaSec = Math.min((now - this.lastTimestamp) / 1000, 0.05);
      this.lastTimestamp = now;
      this.elapsedSec += deltaSec;

      this.cameraRig.update(deltaSec);
      if (this.paActor.root.visible) {
        this.paActor.update(this.elapsedSec, deltaSec, this.isMobile, this.layoutState);
      }
      this.activeWorld?.update(this.elapsedSec, deltaSec, this.layoutState, this.isMobile);

      this.renderer.render(this.scene, this.cameraRig.camera);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public dispose(): void {
    this.isDisposed = true;
    this.isPaused = true;
    document.body.style.cursor = "";

    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.scrollRafId !== null) {
      cancelAnimationFrame(this.scrollRafId);
      this.scrollRafId = null;
    }
    if (this.settleTimerId !== null) {
      clearTimeout(this.settleTimerId);
      this.settleTimerId = null;
    }
    if (this.contextLostTimer !== null) {
      clearTimeout(this.contextLostTimer);
      this.contextLostTimer = null;
    }

    window.removeEventListener("resize", this.handleResize);
    window.removeEventListener("scroll", this.handleScroll);
    window.removeEventListener("pointermove", this.handlePointerMove);
    window.removeEventListener("pointerdown", this.handlePointerDown);
    document.removeEventListener("visibilitychange", this.handleVisibilityChange);
    this.canvas.removeEventListener("webglcontextlost", this.handleContextLost);
    this.canvas.removeEventListener("webglcontextrestored", this.handleContextRestored);

    this.activeWorld?.dispose();
    this.activeWorld = null;
    this.paActor.dispose();
    disposeObject3D(this.scene);
    this.envRT.dispose();
    this.pmremGenerator.dispose();
    this.renderer.dispose();
  }
}
