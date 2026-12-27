import * as THREE from "three";
import type { ClientPersona, PAState, ThemeId } from "../types/portfolio.js";
import { disposeObject3D } from "./dispose.js";
import { createFresnelCoreMaterial } from "./shaders.js";
import type { CenterpieceLayoutState } from "./worlds/types.js";

interface PAPalette {
  bodyHex: number;
  metalness: number;
  roughness: number;
  clearcoat: number;
  corePrimary: number;
  coreSecondary: number;
  ringHex: number;
  visorBarHex: number;
}

const PA_PALETTES: Record<ThemeId, PAPalette> = {
  gate: {
    bodyHex: 0x1a1d24,
    metalness: 0.72,
    roughness: 0.22,
    clearcoat: 0.85,
    corePrimary: 0x3bff6f,
    coreSecondary: 0x38e8ff,
    ringHex: 0xe5e7eb,
    visorBarHex: 0x3bff6f,
  },
  client: {
    bodyHex: 0x161614,
    metalness: 0.84,
    roughness: 0.18,
    clearcoat: 0.9,
    corePrimary: 0xe5a00d,
    coreSecondary: 0xfde68a,
    ringHex: 0xe5a00d,
    visorBarHex: 0xf4c76b,
  },
  developer: {
    bodyHex: 0x121418,
    metalness: 0.86,
    roughness: 0.24,
    clearcoat: 0.7,
    corePrimary: 0x3bff6f,
    coreSecondary: 0x38e8ff,
    ringHex: 0x3bff6f,
    visorBarHex: 0x3bff6f,
  },
  casual: {
    bodyHex: 0xfcf7ec,
    metalness: 0.08,
    roughness: 0.24,
    clearcoat: 0.95,
    corePrimary: 0xe05a33,
    coreSecondary: 0x1f6e6a,
    ringHex: 0xe05a33,
    visorBarHex: 0xe05a33,
  },
};

const DESKTOP_ROAM_WAYPOINTS: readonly [number, number, number][] = [
  [3.65, 1.85, 1.85],
  [-2.85, 1.85, 1.95],
  [-3.25, -1.25, 2.1],
  [0.25, 2.05, 1.75],
  [3.45, -1.1, 2.15],
  [-0.95, -1.45, 2.05],
];

const MOBILE_ROAM_WAYPOINTS: readonly [number, number, number][] = [
  [1.2, 2.1, 1.85],
  [-1.15, 2.05, 1.9],
  [-1.1, -1.55, 2.0],
  [1.15, -1.4, 2.0],
];

/**
 * Sculptural Physical 3D Personal Assistant ("Don Ops").
 * Inspired by tactile industrial hardware (Braun / Teenage Engineering):
 * clearcoated anodized/ceramic shell catching studio IBL reflections,
 * custom GLSL Fresnel core seam, clean dark optical visor with expressive light-bars,
 * and a precision gimbal ring.
 */
export class PAActor {
  public readonly root: THREE.Group;
  public readonly hitCollider: THREE.Mesh;

  private readonly bodyGroup = new THREE.Group();
  private readonly shellMat: THREE.MeshPhysicalMaterial;
  private readonly coreMat: THREE.ShaderMaterial;
  private readonly ringMat: THREE.MeshStandardMaterial;
  private readonly visorBarMat: THREE.MeshBasicMaterial;
  private readonly gimbalRing: THREE.Mesh;
  private readonly visorBars: THREE.Mesh[] = [];

  private readonly targetPos = new THREE.Vector3(0, 1.35, 2.2);
  private readonly currentPos = new THREE.Vector3(0, 1.35, 2.2);
  private readonly prevPos = new THREE.Vector3(0, 1.35, 2.2);
  private readonly lookTarget = new THREE.Vector3(0, 0, 10);

  private readonly targetBodyColor = new THREE.Color(PA_PALETTES.gate.bodyHex);
  private readonly targetCorePrimary = new THREE.Color(PA_PALETTES.gate.corePrimary);
  private readonly targetCoreSecondary = new THREE.Color(PA_PALETTES.gate.coreSecondary);
  private readonly targetRingColor = new THREE.Color(PA_PALETTES.gate.ringHex);
  private readonly targetVisorColor = new THREE.Color(PA_PALETTES.gate.visorBarHex);
  private readonly degradedColor = new THREE.Color(0xf59e0b);

  private targetMetalness = PA_PALETTES.gate.metalness;
  private targetRoughness = PA_PALETTES.gate.roughness;
  private activeTheme: ThemeId = "gate";
  private gatePreview: ClientPersona | null = null;
  private paState: PAState = "PATROLLING";
  private pointerX = 0;
  private pointerY = 0;
  private pulseBoost = 0;
  private roamIndex = 0;
  private nextRoamSwitchSec = 4.5;
  private lastLayoutPhase: CenterpieceLayoutState["phase"] = "hero";

  constructor() {
    this.root = new THREE.Group();
    this.root.name = "DonOpsSculpturalPA";
    this.root.add(this.bodyGroup);

    const p = PA_PALETTES.gate;
    this.shellMat = new THREE.MeshPhysicalMaterial({
      color: p.bodyHex,
      metalness: p.metalness,
      roughness: p.roughness,
      clearcoat: p.clearcoat,
      clearcoatRoughness: 0.1,
    });

    this.coreMat = createFresnelCoreMaterial(p.corePrimary, p.coreSecondary);

    this.ringMat = new THREE.MeshStandardMaterial({
      color: p.ringHex,
      emissive: p.corePrimary,
      emissiveIntensity: 0.45,
      metalness: 0.85,
      roughness: 0.22,
    });

    const visorGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x090b10,
      metalness: 0.15,
      roughness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    });

    this.visorBarMat = new THREE.MeshBasicMaterial({ color: p.visorBarHex });

    // Sculpted precision upper/lower shells leaving an illuminated Fresnel seam
    const upperCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.46, 36, 18, 0, Math.PI * 2, 0, Math.PI * 0.44),
      this.shellMat
    );
    upperCap.position.y = 0.04;
    const lowerCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 36, 18, 0, Math.PI * 2, Math.PI * 0.56, Math.PI * 0.44),
      this.shellMat
    );
    lowerCap.position.y = -0.04;

    const core = new THREE.Mesh(new THREE.SphereGeometry(0.41, 28, 28), this.coreMat);
    this.bodyGroup.add(upperCap, lowerCap, core);

    // Optical front lens visor
    const visor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.475, 0.475, 0.22, 32, 1, true, -Math.PI * 0.26, Math.PI * 0.52),
      visorGlassMat
    );
    visor.position.y = 0.02;
    this.bodyGroup.add(visor);

    // 3 Crisp expressive optical light-bars (minimalist, clean silhouette)
    const barGeom = new THREE.BoxGeometry(0.055, 0.1, 0.02);
    const barOffsets = [-0.14, 0, 0.14];
    for (const off of barOffsets) {
      const bar = new THREE.Mesh(barGeom, this.visorBarMat);
      const angle = off * 1.5;
      bar.position.set(Math.sin(angle) * 0.485, 0.02, Math.cos(angle) * 0.485);
      bar.rotation.y = angle;
      this.visorBars.push(bar);
      this.bodyGroup.add(bar);
    }

    // Single sleek precision gimbal ring
    this.gimbalRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.018, 14, 64),
      this.ringMat
    );
    this.gimbalRing.rotation.x = Math.PI * 0.38;
    this.bodyGroup.add(this.gimbalRing);

    // Raycast collider tagged clearly for direct click-to-chat
    this.hitCollider = new THREE.Mesh(
      new THREE.SphereGeometry(0.82, 14, 14),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.hitCollider.userData = {
      interactableId: "pa:don-ops",
      interactableLabel: "CLICK TO CHAT · DON OPS",
      isPAActor: true,
    };
    this.root.add(this.hitCollider);
  }

  public applyTheme(theme: ThemeId): void {
    this.activeTheme = theme;
    this.gatePreview = null;
    this.setPaletteTargets(PA_PALETTES[theme]);
    this.pulseBoost = 0.9;
  }

  public setGatePreview(persona: ClientPersona | null): void {
    if (this.activeTheme !== "gate") return;
    this.gatePreview = persona;
    this.setPaletteTargets(persona ? PA_PALETTES[persona] : PA_PALETTES.gate);
  }

  private setPaletteTargets(p: PAPalette): void {
    this.targetBodyColor.setHex(p.bodyHex);
    this.targetCorePrimary.setHex(p.corePrimary);
    this.targetCoreSecondary.setHex(p.coreSecondary);
    this.targetRingColor.setHex(p.ringHex);
    this.targetVisorColor.setHex(p.visorBarHex);
    this.targetMetalness = p.metalness;
    this.targetRoughness = p.roughness;
  }

  public setState(state: PAState): void {
    this.paState = state;
    if (state === "SPEAKING" || state === "PROMPTING" || state === "GUIDING") {
      this.pulseBoost = 0.85;
    }
  }

  public setPointer(ndcX: number, ndcY: number): void {
    this.pointerX = ndcX;
    this.pointerY = ndcY;
  }

  public triggerCuriosityHop(): void {
    this.pulseBoost = 0.75;
    this.roamIndex = (this.roamIndex + 1) % DESKTOP_ROAM_WAYPOINTS.length;
    this.nextRoamSwitchSec = 0;
  }

  public update(
    elapsedSec: number,
    deltaSec: number,
    isMobile: boolean,
    layout?: CenterpieceLayoutState
  ): void {
    const dt = Math.min(deltaSec, 0.05);
    const moveLerp = 1 - Math.exp((this.activeTheme === "gate" ? -4.8 : -2.6) * dt);
    const colorLerp = 1 - Math.exp(-5.2 * dt);

    // 1. Position Choreography:
    // - Landing Gate: Sweeps & patrols the open stage, swooping toward hovered choice
    // - Active World: Roams smoothly across viewport waypoints, avoids assembled centerpiece center,
    //   and glides near the chat window when speaking/prompting.
    if (this.activeTheme === "gate") {
      const spanX = isMobile ? 1.0 : 2.35;
      const baseY = isMobile ? 1.55 : 1.15;
      if (this.gatePreview === "client") {
        this.targetPos.set(isMobile ? -0.85 : -2.2, baseY - 0.1, 2.5);
      } else if (this.gatePreview === "developer") {
        this.targetPos.set(0, baseY + 0.12, 2.75);
      } else if (this.gatePreview === "casual") {
        this.targetPos.set(isMobile ? 0.85 : 2.2, baseY - 0.1, 2.5);
      } else {
        this.targetPos.set(
          Math.sin(elapsedSec * 0.78) * spanX,
          baseY + Math.sin(elapsedSec * 1.56) * 0.28,
          2.3 + Math.cos(elapsedSec * 0.78) * 0.35
        );
      }
      this.root.scale.setScalar(isMobile ? 0.85 : 1.02);
    } else {
      const waypoints = isMobile ? MOBILE_ROAM_WAYPOINTS : DESKTOP_ROAM_WAYPOINTS;
      if (layout && layout.phase !== this.lastLayoutPhase) {
        this.lastLayoutPhase = layout.phase;
        this.roamIndex = (this.roamIndex + 1) % waypoints.length;
        this.nextRoamSwitchSec = elapsedSec + 5.5;
      } else if (elapsedSec >= this.nextRoamSwitchSec) {
        this.roamIndex = (this.roamIndex + 1) % waypoints.length;
        this.nextRoamSwitchSec = elapsedSec + 5.5;
      }

      if (this.paState === "SPEAKING" || this.paState === "PROMPTING") {
        const chatX = isMobile ? 1.05 : 3.15;
        const chatY = isMobile ? 1.65 : -1.2;
        this.targetPos.set(
          chatX + Math.sin(elapsedSec * 1.1) * 0.16,
          chatY + Math.cos(elapsedSec * 1.7) * 0.12,
          2.3
        );
      } else {
        const wp = waypoints[this.roamIndex % waypoints.length];
        const driftX = Math.sin(elapsedSec * 0.62) * (isMobile ? 0.18 : 0.42);
        const driftY = Math.sin(elapsedSec * 1.18) * (isMobile ? 0.14 : 0.28);
        const curBiasX = this.pointerX * (isMobile ? 0.2 : 0.52);
        const curBiasY = this.pointerY * (isMobile ? 0.15 : 0.32);

        let destX = THREE.MathUtils.clamp(
          wp[0] + driftX + curBiasX,
          isMobile ? -1.45 : -3.85,
          isMobile ? 1.45 : 3.95
        );
        let destY = THREE.MathUtils.clamp(
          wp[1] + driftY + curBiasY,
          isMobile ? -1.85 : -1.75,
          isMobile ? 2.2 : 2.1
        );
        const destZ = wp[2] + Math.cos(elapsedSec * 0.7) * 0.2;

        // Gently orbit around assembled centerpiece so Don Ops never blocks keycaps/panels
        if (layout && layout.explodeFactor < 0.4) {
          const exhibitX = layout.targetNdcX * (isMobile ? 2.0 : 4.55);
          const exhibitY = layout.targetNdcY * (isMobile ? 2.6 : 2.45);
          const dx = destX - exhibitX;
          const dy = destY - exhibitY;
          const distSq = dx * dx + dy * dy;
          const minRadius = isMobile ? 1.55 : 2.45;
          if (distSq < minRadius * minRadius) {
            const dist = Math.max(0.05, Math.sqrt(distSq));
            destX = exhibitX + (dx / dist) * minRadius;
            destY = exhibitY + (dy / dist) * minRadius;
          }
        }

        this.targetPos.set(destX, destY, destZ);
      }

      this.root.scale.setScalar(isMobile ? 0.56 : 0.68);
    }

    this.prevPos.copy(this.currentPos);
    this.currentPos.lerp(this.targetPos, moveLerp);
    this.root.position.copy(this.currentPos);

    // 2. Smooth pointer gaze + dynamic flight bank
    this.lookTarget.set(
      this.currentPos.x + this.pointerX * 3.0,
      this.currentPos.y + this.pointerY * 1.5,
      this.currentPos.z + 6.5
    );
    const velX = this.currentPos.x - this.prevPos.x;
    const bankZ = THREE.MathUtils.clamp(
      (this.targetPos.x - this.currentPos.x) * -0.18 - velX * 1.4,
      -0.32,
      0.32
    );
    this.bodyGroup.lookAt(this.lookTarget);
    this.bodyGroup.rotateZ(bankZ);

    // 3. Smooth material & GLSL shader uniforms transition
    this.shellMat.color.lerp(this.targetBodyColor, colorLerp);
    this.shellMat.metalness += (this.targetMetalness - this.shellMat.metalness) * colorLerp;
    this.shellMat.roughness += (this.targetRoughness - this.shellMat.roughness) * colorLerp;

    const uPrimary = this.coreMat.uniforms.uPrimary.value as THREE.Color;
    const uSecondary = this.coreMat.uniforms.uSecondary.value as THREE.Color;
    uPrimary.lerp(this.paState === "DEGRADED" ? this.degradedColor : this.targetCorePrimary, colorLerp);
    uSecondary.lerp(this.targetCoreSecondary, colorLerp);

    this.pulseBoost = Math.max(0, this.pulseBoost - dt * 1.4);
    this.coreMat.uniforms.uTime.value = elapsedSec;
    this.coreMat.uniforms.uPulse.value = this.pulseBoost;

    this.ringMat.color.lerp(this.targetRingColor, colorLerp);
    this.ringMat.emissive.lerp(uPrimary, colorLerp);
    this.visorBarMat.color.lerp(
      this.paState === "DEGRADED" ? this.degradedColor : this.targetVisorColor,
      colorLerp
    );

    // 4. Precision gimbal orbit
    const spin = this.paState === "THINKING" ? 2.8 : this.paState === "SPEAKING" ? 1.7 : 0.85;
    this.gimbalRing.rotation.z += dt * spin;
    this.gimbalRing.rotation.y += dt * (spin * 0.4);

    // 5. Expressive optical visor bars
    for (let i = 0; i < this.visorBars.length; i++) {
      const bar = this.visorBars[i];
      if (this.paState === "SPEAKING" || this.paState === "PROMPTING") {
        bar.scale.y = 0.45 + Math.abs(Math.sin(elapsedSec * 12 + i * 1.3)) * 1.35;
      } else if (this.paState === "THINKING") {
        bar.scale.y = 0.4 + Math.max(0, Math.sin(elapsedSec * 8 - i * 0.9)) * 1.1;
      } else {
        const blink = Math.sin(elapsedSec * 0.85) > 0.965 ? 0.15 : 1;
        bar.scale.y = (i === 1 ? 0.85 : 0.65) * blink;
      }
    }
  }

  public dispose(): void {
    disposeObject3D(this.root);
  }
}
