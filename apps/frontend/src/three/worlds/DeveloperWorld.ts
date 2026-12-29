import * as THREE from "three";
import { getTechLogoDataUri } from "../../data/tech-logos.js";
import { disposeObject3D } from "../dispose.js";
import {
  createBeveledPlateGeometry,
  createGlowHaloTexture,
  createLegendTexture,
  createTaperedKeycapGeometry,
} from "../procedural-parts.js";
import type { CenterpieceLayoutState, InteractiveWorldScene } from "./types.js";

export interface DevKeyModuleSpec {
  id: string;
  archNodeIndex: number;
  title: string;
  sublabel: string;
  code: string;
  hoverLabel: string;
  row: number;
  col: number;
  capHex: number;
  bgColor: string;
  fgColor: string;
  accentColor: string;
}

export const DEV_KEY_MODULES: readonly DevKeyModuleSpec[] = [
  // Row 0: 3D & Client Engine (Node 0)
  { id: "key-three", archNodeIndex: 0, title: "THREE", sublabel: "WEBGL2", code: "01", hoverLabel: "THREE.JS // IMPERATIVE SCENE ENGINE", row: 0, col: 0, capHex: 0x161920, bgColor: "#14171E", fgColor: "#F2F1EC", accentColor: "#3BFF6F" },
  { id: "key-webgl", archNodeIndex: 0, title: "GLSL", sublabel: "SHADERS", code: "02", hoverLabel: "CUSTOM GLSL // FRESNEL + IBL", row: 0, col: 1, capHex: 0x161920, bgColor: "#14171E", fgColor: "#F2F1EC", accentColor: "#38E8FF" },
  { id: "key-react", archNodeIndex: 0, title: "REACT", sublabel: "DUMB HUD", code: "03", hoverLabel: "REACT 18 // 0 SETSTATE/FRAME", row: 0, col: 2, capHex: 0x0e2a36, bgColor: "#0E2A36", fgColor: "#E0F7FF", accentColor: "#38E8FF" },
  { id: "key-ts", archNodeIndex: 0, title: "TS", sublabel: "STRICT", code: "04", hoverLabel: "TYPESCRIPT 5 // ZERO-ANY", row: 0, col: 3, capHex: 0x1b3557, bgColor: "#1B3557", fgColor: "#FFFFFF", accentColor: "#93C5FD" },

  // Row 1: Runtime & Off-Thread Compute (Node 2)
  { id: "key-node", archNodeIndex: 2, title: "NODE", sublabel: "LTS", code: "05", hoverLabel: "NODE.JS // NON-BLOCKING I/O", row: 1, col: 0, capHex: 0x162b1f, bgColor: "#162B1F", fgColor: "#ECFDF5", accentColor: "#3BFF6F" },
  { id: "key-piscina", archNodeIndex: 2, title: "PISCINA", sublabel: "WORKERS", code: "06", hoverLabel: "PISCINA // ZERO-KERF 2D GLASS", row: 1, col: 1, capHex: 0x3bff6f, bgColor: "#3BFF6F", fgColor: "#0B0C0E", accentColor: "#0B0C0E" },
  { id: "key-express", archNodeIndex: 1, title: "EXPRESS", sublabel: "GATEWAY", code: "07", hoverLabel: "EXPRESS // STATELESS API GATEWAY", row: 1, col: 2, capHex: 0x1b1d22, bgColor: "#1B1D22", fgColor: "#F2F1EC", accentColor: "#3BFF6F" },
  { id: "key-zod", archNodeIndex: 4, title: "ZOD", sublabel: "SCHEMA", code: "08", hoverLabel: "ZOD // ZERO-TRUST CONTRACTS", row: 1, col: 3, capHex: 0x1c2541, bgColor: "#1C2541", fgColor: "#E2E8F0", accentColor: "#38E8FF" },

  // Row 2: State Boundary, Databases & RAG (Nodes 1, 3 & 4)
  { id: "key-redis", archNodeIndex: 1, title: "REDIS", sublabel: "UPSTASH", code: "09", hoverLabel: "UPSTASH REDIS // SINGLE STATE OWNER", row: 2, col: 0, capHex: 0x451414, bgColor: "#451414", fgColor: "#FEE2E2", accentColor: "#FB7185" },
  { id: "key-mongo", archNodeIndex: 3, title: "MONGO", sublabel: "ATLAS", code: "10", hoverLabel: "MONGODB ATLAS // DOCUMENT STORE", row: 2, col: 1, capHex: 0x132f22, bgColor: "#132F22", fgColor: "#DCFCE7", accentColor: "#3BFF6F" },
  { id: "key-postgres", archNodeIndex: 3, title: "POSTGRES", sublabel: "NEON DB", code: "11", hoverLabel: "POSTGRESQL (NEON) // FOCIT LMS", row: 2, col: 2, capHex: 0xf2f1ec, bgColor: "#F2F1EC", fgColor: "#0B0C0E", accentColor: "#0B0C0E" },
  { id: "key-rag", archNodeIndex: 4, title: "RAG", sublabel: "SOCRATIC", code: "12", hoverLabel: "NODE.JS RAG // WHATSAPP AI TUTOR", row: 2, col: 3, capHex: 0x16242c, bgColor: "#16242C", fgColor: "#CFFAFE", accentColor: "#38E8FF" },

  // Row 3: Guardrails, PoW & Async Queues (Nodes 1, 3 & 4)
  { id: "key-ast", archNodeIndex: 1, title: "AST", sublabel: "BOUNDARY", code: "13", hoverLabel: "CHECK-STATE-BOUNDARY.MJS // CI GATE", row: 3, col: 0, capHex: 0x261d3a, bgColor: "#261D3A", fgColor: "#F3E8FF", accentColor: "#C084FC" },
  { id: "key-pow", archNodeIndex: 4, title: "POW", sublabel: "SHA-256", code: "14", hoverLabel: "HASHCASH POW // OFF-THREAD WORKER", row: 3, col: 1, capHex: 0x1b1d22, bgColor: "#1B1D22", fgColor: "#F2F1EC", accentColor: "#3BFF6F" },
  { id: "key-qstash", archNodeIndex: 3, title: "QSTASH", sublabel: "UPSTASH", code: "15", hoverLabel: "UPSTASH QSTASH // ASYNC QUEUES", row: 3, col: 2, capHex: 0x2a1f45, bgColor: "#2A1F45", fgColor: "#EDE9FE", accentColor: "#A78BFA" },
  { id: "key-gemini", archNodeIndex: 4, title: "GEMINI", sublabel: "STRUCT", code: "16", hoverLabel: "GEMINI // STRUCTURED PA PROTOCOL", row: 3, col: 3, capHex: 0x172536, bgColor: "#172536", fgColor: "#E0F2FE", accentColor: "#38E8FF" },
] as const;

interface KeyRuntime {
  spec: DevKeyModuleSpec;
  group: THREE.Group;
  capMat: THREE.MeshStandardMaterial;
  haloMat: THREE.MeshBasicMaterial;
  basePos: THREE.Vector3;
  explodeDir: THREE.Vector3;
  explodeRot: THREE.Vector3;
  stagger: number;
  currentLift: number;
  bounce: number;
}

/**
 * Developer World Centerpiece: The 16-Module 3D Hardware Systems Deck.
 * Sculpted vertex-tapered key-modules on a beveled matte-black chassis with
 * acid-mint underglow skirt, procedural CanvasTexture legends, idle living pulse,
 * and full Assemble → Explode/Blur → Reassemble lifecycle.
 */
export class DeveloperWorld implements InteractiveWorldScene {
  private readonly group = new THREE.Group();
  private readonly deckRoot = new THREE.Group();
  private readonly chassisGroup = new THREE.Group();
  private readonly keys: KeyRuntime[] = [];
  private readonly interactables: THREE.Object3D[] = [];
  private readonly floatCubes: THREE.InstancedMesh;
  private readonly cubeSeeds: Array<{ x: number; y: number; z: number; speed: number; phase: number }>;
  private readonly dummy = new THREE.Object3D();

  private hoveredPartId: string | null = null;
  private selectedPartId: string | null = null;
  private currentScale = 1;
  private currentYaw = -0.36;
  private currentPos = new THREE.Vector3(1.5, -0.25, 0);
  private idleKeyIndex = 5;
  private nextIdleSwitch = 1.4;
  private disposed = false;

  constructor() {
    this.group.name = "DeveloperWorld";
    this.group.add(this.deckRoot);
    this.deckRoot.add(this.chassisGroup);

    // 1. Matte Charcoal Beveled Hardware Chassis + Acid-Mint Underglow Skirt
    const chassis = new THREE.Mesh(
      createBeveledPlateGeometry(4.1, 4.1, 0.34, 0.16, 0.05),
      new THREE.MeshStandardMaterial({
        color: 0x141517,
        roughness: 0.52,
        metalness: 0.18,
      })
    );
    chassis.position.y = -0.36;

    const underglow = new THREE.Mesh(
      createBeveledPlateGeometry(4.18, 4.18, 0.06, 0.16, 0.02),
      new THREE.MeshBasicMaterial({ color: 0x3bff6f, transparent: true, opacity: 0.9 })
    );
    underglow.position.y = -0.41;

    this.chassisGroup.add(chassis, underglow);

    // 2. Build 16 Vertex-Tapered Sculpted 3D Key-Modules (4×4)
    const keyGeom = createTaperedKeycapGeometry(0.8, 0.8, 0.36, 0.09, 0.16);
    keyGeom.computeBoundingBox();
    const keyTopY = (keyGeom.boundingBox?.max.y ?? 0.43) + 0.004;
    const legendGeom = new THREE.PlaneGeometry(0.56, 0.56);
    const haloGeom = new THREE.PlaneGeometry(1.18, 1.18);
    const haloTex = createGlowHaloTexture("59, 255, 111");

    const spacing = 0.94;
    const offset = 1.5 * spacing;

    DEV_KEY_MODULES.forEach((spec, idx) => {
      const keyGroup = new THREE.Group();
      const basePos = new THREE.Vector3(
        spec.col * spacing - offset,
        0.02,
        spec.row * spacing - offset
      );
      keyGroup.position.copy(basePos);

      const capMat = new THREE.MeshStandardMaterial({
        color: spec.capHex,
        roughness: 0.4,
        metalness: 0.06,
      });

      const capMesh = new THREE.Mesh(keyGeom, capMat);
      capMesh.userData = {
        interactableId: spec.id,
        archNodeIndex: spec.archNodeIndex,
        interactableLabel: spec.hoverLabel,
      };

      const legendTex = createLegendTexture({
        title: spec.title,
        sublabel: spec.sublabel,
        cornerCode: spec.code,
        bgColor: spec.bgColor,
        fgColor: spec.fgColor,
        accentColor: spec.accentColor,
        iconDataUri: getTechLogoDataUri(spec.id) ?? undefined,
        isDisposed: () => this.disposed,
      });
      const legendMesh = new THREE.Mesh(
        legendGeom,
        new THREE.MeshBasicMaterial({
          map: legendTex,
          transparent: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        })
      );
      legendMesh.rotation.x = -Math.PI / 2;
      legendMesh.position.y = keyTopY;
      legendMesh.userData = capMesh.userData;

      const haloMat = new THREE.MeshBasicMaterial({
        map: haloTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const haloMesh = new THREE.Mesh(haloGeom, haloMat);
      haloMesh.rotation.x = -Math.PI / 2;
      haloMesh.position.y = -0.01;

      keyGroup.add(capMesh, legendMesh, haloMesh);
      this.deckRoot.add(keyGroup);
      this.interactables.push(capMesh);

      const angle = (idx / DEV_KEY_MODULES.length) * Math.PI * 2 + 0.35;
      this.keys.push({
        spec,
        group: keyGroup,
        capMat,
        haloMat,
        basePos,
        explodeDir: new THREE.Vector3(
          Math.cos(angle) * (2.6 + (idx % 4) * 0.7),
          (idx % 2 === 0 ? 1 : -1) * (1.1 + (idx % 3) * 0.6),
          (Math.sin(angle) - 0.25) * 2.1
        ),
        explodeRot: new THREE.Vector3(
          (idx % 2 === 0 ? 1 : -1) * 1.9,
          (idx % 3 === 0 ? 1 : -1) * 1.6,
          (idx % 2 === 1 ? 1 : -1) * 1.4
        ),
        stagger: idx * 0.025,
        currentLift: 0,
        bounce: 0,
      });
    });

    // 3. Subtle Ambient Pixel Cubes (Acid Mint + Chalk, desktop dock/hero only)
    const count = 20;
    this.cubeSeeds = [];
    const cubeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.4,
      metalness: 0.1,
      transparent: true,
      opacity: 0.28,
    });
    this.floatCubes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), cubeMat, count);
    const mint = new THREE.Color(0x3bff6f);
    const chalk = new THREE.Color(0xe2e8f0);
    for (let i = 0; i < count; i++) {
      this.cubeSeeds.push({
        x: (Math.random() - 0.5) * 15,
        y: (Math.random() - 0.4) * 8,
        z: -2.2 - Math.random() * 5.5,
        speed: 0.35 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
      });
      this.floatCubes.setColorAt(i, i % 2 === 0 ? mint : chalk);
    }
    this.group.add(this.floatCubes);
  }

  public mount(parent: THREE.Group): void {
    parent.add(this.group);
  }

  public getInteractables(): THREE.Object3D[] {
    return this.interactables;
  }

  public setHoveredPart(partId: string | null): void {
    this.hoveredPartId = partId;
  }

  public setSelectedPart(partId: string | null): void {
    this.selectedPartId = partId;
  }

  public triggerPartBounce(partId: string): void {
    for (const k of this.keys) {
      if (k.spec.id === partId || `node-${k.spec.archNodeIndex}` === partId) {
        k.bounce = 1.0;
      }
    }
  }

  public update(
    elapsedSec: number,
    deltaSec: number,
    layout: CenterpieceLayoutState,
    isMobile: boolean
  ): void {
    const dt = Math.min(deltaSec, 0.05);
    const lerp = 1 - Math.exp(-6.0 * dt);

    // Living idle keycap pulse every ~1.5s when user isn't hovering
    if (elapsedSec > this.nextIdleSwitch) {
      this.idleKeyIndex = (this.idleKeyIndex + 3 + Math.floor(Math.random() * 5)) % this.keys.length;
      this.nextIdleSwitch = elapsedSec + 1.5;
    }

    const worldSpanX = isMobile ? 2.0 : 4.55;
    const worldSpanY = isMobile ? 2.75 : 2.55;
    const assembleLiftY = (1 - THREE.MathUtils.clamp(layout.explodeFactor, 0, 1)) * 0.26;
    const targetX = layout.targetNdcX * worldSpanX;
    const targetY = layout.targetNdcY * worldSpanY + assembleLiftY + Math.sin(elapsedSec * 1.25) * 0.06;

    this.currentPos.x += (targetX - this.currentPos.x) * lerp;
    this.currentPos.y += (targetY - this.currentPos.y) * lerp;

    const anchorPresence = 1 - THREE.MathUtils.smoothstep(layout.explodeFactor, 0.28, 0.72);
    // On mobile, show the 3D deck strictly when inside the dedicated dock slot so text stays crisp.
    // On desktop, hide deck & confetti cleanly while reading between anchors.
    this.deckRoot.visible = !isMobile
      ? anchorPresence > 0.02
      : layout.phase === "dock" && anchorPresence > 0.25;
    this.floatCubes.visible = !isMobile && anchorPresence > 0.15;

    const desiredScale = layout.scale * (isMobile ? 0.52 : 0.78);
    this.currentScale += (desiredScale - this.currentScale) * lerp;
    this.currentYaw += (layout.yaw - this.currentYaw) * lerp;

    this.deckRoot.position.copy(this.currentPos);
    this.deckRoot.scale.setScalar(this.currentScale);
    this.deckRoot.rotation.set(0.66 + Math.sin(elapsedSec * 0.65) * 0.04, this.currentYaw, -0.05);

    const e = THREE.MathUtils.clamp(layout.explodeFactor, 0, 1);
    const chassisScale = Math.max(0.001, 1 - e * 0.96);
    this.chassisGroup.scale.setScalar(chassisScale);
    this.chassisGroup.rotation.y = e * 1.6;
    this.chassisGroup.visible = chassisScale > 0.04;

    for (let i = 0; i < this.keys.length; i++) {
      const k = this.keys[i];
      const localE = THREE.MathUtils.clamp((e - k.stagger) / Math.max(0.2, 1 - k.stagger), 0, 1);
      const easeE = localE * localE * (3 - 2 * localE);

      const nodeTag = `node-${k.spec.archNodeIndex}`;
      const isDirectHover = this.hoveredPartId === k.spec.id;
      const isGroupActive =
        isDirectHover ||
        this.hoveredPartId === nodeTag ||
        this.selectedPartId === k.spec.id ||
        this.selectedPartId === nodeTag;
      const isIdleBreath = !this.hoveredPartId && i === this.idleKeyIndex && easeE < 0.15;

      k.bounce = Math.max(0, k.bounce - dt * 5.2);
      const pressDepth = Math.sin(k.bounce * Math.PI) * -0.18;
      const targetLift =
        easeE < 0.2
          ? (isDirectHover ? 0.28 : isGroupActive ? 0.18 : isIdleBreath ? 0.09 : 0) + pressDepth
          : 0;
      k.currentLift += (targetLift - k.currentLift) * (1 - Math.exp(-13 * dt));

      k.group.position.set(
        k.basePos.x + k.explodeDir.x * easeE,
        k.basePos.y + k.currentLift + k.explodeDir.y * easeE + Math.sin(elapsedSec * 1.4 + i) * 0.09 * easeE,
        k.basePos.z + k.explodeDir.z * easeE
      );

      k.group.rotation.set(
        k.explodeRot.x * easeE,
        k.explodeRot.y * easeE,
        k.explodeRot.z * easeE
      );

      const targetHalo = (isGroupActive || isIdleBreath) && easeE < 0.25 ? (isDirectHover ? 0.95 : 0.65) : 0;
      k.haloMat.opacity += (targetHalo - k.haloMat.opacity) * lerp;
    }

    for (let i = 0; i < this.cubeSeeds.length; i++) {
      const seed = this.cubeSeeds[i];
      this.dummy.position.set(seed.x, seed.y + Math.sin(elapsedSec * seed.speed + seed.phase) * 0.32, seed.z);
      this.dummy.rotation.set(elapsedSec * seed.speed * 0.6, elapsedSec * seed.speed * 0.4, 0);
      this.dummy.updateMatrix();
      this.floatCubes.setMatrixAt(i, this.dummy.matrix);
    }
    this.floatCubes.instanceMatrix.needsUpdate = true;
  }

  public dispose(): void {
    this.disposed = true;
    disposeObject3D(this.group);
  }
}
