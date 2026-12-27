import * as THREE from "three";
import { disposeObject3D } from "../dispose.js";
import {
  createBeveledPlateGeometry,
  createGlowHaloTexture,
  createLegendTexture,
} from "../procedural-parts.js";
import type { CenterpieceLayoutState, InteractiveWorldScene } from "./types.js";

export interface CutPanelSpec {
  id: string;
  caseId: string;
  label: string;
  title: string;
  sublabel: string;
  code: string;
  /** Position & dimensions in local cutting-table coordinates */
  x: number;
  z: number;
  w: number;
  d: number;
  bgColor: string;
  fgColor: string;
  accentColor: string;
  plateHex: number;
}

export const CUT_PANEL_SPECS: readonly CutPanelSpec[] = [
  // Row 1 — ScrapZero Zero-Kerf Glass Sheet
  { id: "cut-scrapzero", caseId: "case-scrapzero", label: "SCRAPZERO // ZERO-KERF GLASS", title: "SCRAPZERO", sublabel: "0MM KERF", code: "A1", x: -1.32, z: -0.92, w: 1.56, d: 0.78, bgColor: "#141413", fgColor: "#F5EFE4", accentColor: "#E5A00D", plateHex: 0x1a1a18 },
  { id: "cut-guillotine", caseId: "case-scrapzero", label: "2D GUILLOTINE GLASS OPTIMIZER", title: "GUILLOTINE", sublabel: "2D PACK", code: "A2", x: 0.28, z: -0.92, w: 1.44, d: 0.78, bgColor: "#E5A00D", fgColor: "#111110", accentColor: "#111110", plateHex: 0xd9960b },
  { id: "cut-pdfmake", caseId: "case-scrapzero", label: "PDFMAKE PRINTABLE CUT-SHEETS", title: "PDFMAKE", sublabel: "CUT-SHEET", code: "A3", x: 1.56, z: -0.92, w: 0.96, d: 0.78, bgColor: "#26282C", fgColor: "#F5EFE4", accentColor: "#E5A00D", plateHex: 0x2a2d32 },

  // Row 2 — Muytech + RightAware + KAC
  { id: "cut-muytech", caseId: "case-scrapzero", label: "MUYTECH ALUMINIUM · IPAJA, LAGOS", title: "MUYTECH", sublabel: "LAGOS, NG", code: "B1", x: -1.56, z: -0.02, w: 1.08, d: 0.82, bgColor: "#D6D1C6", fgColor: "#111110", accentColor: "#9A6700", plateHex: 0xcbc6ba },
  { id: "cut-rightaware", caseId: "case-rightaware", label: "RIGHTAWARE.NG · EN & PIDGIN", title: "RIGHTAWARE", sublabel: "CIVIC AI", code: "B2", x: -0.18, z: -0.02, w: 1.48, d: 0.82, bgColor: "#141413", fgColor: "#F5EFE4", accentColor: "#38BDF8", plateHex: 0x191b1f },
  { id: "cut-kac", caseId: "case-kac", label: "KOLAWOLE & CO · KACFIRMS.COM", title: "KACFIRMS", sublabel: "TAX & ACCT", code: "B3", x: 1.32, z: -0.02, w: 1.34, d: 0.82, bgColor: "#1E242E", fgColor: "#F5EFE4", accentColor: "#E5A00D", plateHex: 0x222936 },

  // Row 3 — FOCITSA + Exact Trim + Sprint
  { id: "cut-focit", caseId: "case-focit", label: "FOCITSA.ORG · FOCIT ECOSYSTEM", title: "FOCITSA", sublabel: "LMS + KB", code: "C1", x: -1.18, z: 0.88, w: 1.84, d: 0.78, bgColor: "#141413", fgColor: "#F5EFE4", accentColor: "#3BFF6F", plateHex: 0x181b19 },
  { id: "cut-trim", caseId: "case-scrapzero", label: "NO DEFAULT SQUARING TRIMS", title: "0MM TRIM", sublabel: "EXACT CUT", code: "C2", x: 0.34, z: 0.88, w: 1.02, d: 0.78, bgColor: "#DDD8CC", fgColor: "#111110", accentColor: "#111110", plateHex: 0xd0cbc0 },
  { id: "cut-sprint", caseId: "case-sprint", label: "START A PROJECT SPRINT", title: "SPRINT", sublabel: "2-6 WKS", code: "C3", x: 1.48, z: 0.88, w: 1.12, d: 0.78, bgColor: "#E5A00D", fgColor: "#111110", accentColor: "#111110", plateHex: 0xda980c },
];

interface CutPanelRuntime {
  spec: CutPanelSpec;
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  haloMat: THREE.MeshBasicMaterial;
  basePos: THREE.Vector3;
  explodeDir: THREE.Vector3;
  explodeRot: THREE.Vector3;
  stagger: number;
  currentLift: number;
  bounce: number;
}

/**
 * Client World Centerpiece — The Live 3D "ScrapZero" Brushed-Aluminium Cutting Table.
 * Assemble (Hero) → Explode into tumbling soft-blurred plates (Reading) →
 * Reassemble inside Interactive Proof Dock → Reassemble at Footer Finale.
 */
export class ClientWorld implements InteractiveWorldScene {
  private readonly group = new THREE.Group();
  private readonly assemblyRoot = new THREE.Group();
  private readonly chassisGroup = new THREE.Group();
  private readonly panels: CutPanelRuntime[] = [];
  private readonly interactables: THREE.Object3D[] = [];
  private readonly floatCubes: THREE.InstancedMesh;
  private readonly cubeSeeds: Array<{ x: number; y: number; z: number; speed: number; phase: number }>;
  private readonly dummy = new THREE.Object3D();

  private hoveredPartId: string | null = null;
  private selectedPartId: string | null = null;
  private currentScale = 1;
  private currentYaw = -0.34;
  private currentPos = new THREE.Vector3(1.5, -0.3, 0);

  constructor() {
    this.group.name = "ClientWorld";
    this.group.add(this.assemblyRoot);
    this.assemblyRoot.add(this.chassisGroup);

    // 1. Brushed Anodized Aluminium Stock Tray Chassis + Brass Underglow Rim
    const trayChassis = new THREE.Mesh(
      createBeveledPlateGeometry(4.55, 2.95, 0.16, 0.12, 0.04),
      new THREE.MeshStandardMaterial({
        color: 0x161718,
        metalness: 0.72,
        roughness: 0.34,
      })
    );
    trayChassis.position.y = -0.18;

    const brassSkirt = new THREE.Mesh(
      createBeveledPlateGeometry(4.62, 3.02, 0.05, 0.12, 0.015),
      new THREE.MeshBasicMaterial({ color: 0xe5a00d, transparent: true, opacity: 0.88 })
    );
    brassSkirt.position.y = -0.22;

    this.chassisGroup.add(trayChassis, brassSkirt);

    // 2. Build the 9 Precision Packed 3D Cut Panels
    const haloTex = createGlowHaloTexture("229, 160, 13");

    CUT_PANEL_SPECS.forEach((spec, idx) => {
      const panelGroup = new THREE.Group();
      const basePos = new THREE.Vector3(spec.x, 0.02, spec.z);
      panelGroup.position.copy(basePos);

      const plateGeom = createBeveledPlateGeometry(spec.w, spec.d, 0.14, 0.05, 0.02);
      const plateMat = new THREE.MeshStandardMaterial({
        color: spec.plateHex,
        metalness: 0.55,
        roughness: 0.28,
      });
      const plateMesh = new THREE.Mesh(plateGeom, plateMat);
      plateMesh.userData = {
        interactableId: spec.id,
        caseId: spec.caseId,
        interactableLabel: spec.label,
      };

      const legendTex = createLegendTexture({
        title: spec.title,
        sublabel: spec.sublabel,
        cornerCode: spec.code,
        bgColor: spec.bgColor,
        fgColor: spec.fgColor,
        accentColor: spec.accentColor,
      });
      const legendPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(spec.w * 0.92, spec.d * 0.88),
        new THREE.MeshBasicMaterial({ map: legendTex, polygonOffset: true, polygonOffsetFactor: -1 })
      );
      legendPlane.rotation.x = -Math.PI / 2;
      legendPlane.position.y = 0.165;
      legendPlane.userData = plateMesh.userData;

      const haloMat = new THREE.MeshBasicMaterial({
        map: haloTex,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      });
      const halo = new THREE.Mesh(
        new THREE.PlaneGeometry(spec.w + 0.45, spec.d + 0.45),
        haloMat
      );
      halo.rotation.x = -Math.PI / 2;
      halo.position.y = -0.005;

      panelGroup.add(plateMesh, legendPlane, halo);
      this.assemblyRoot.add(panelGroup);
      this.interactables.push(plateMesh);

      const angle = (idx / CUT_PANEL_SPECS.length) * Math.PI * 2 + 0.4;
      this.panels.push({
        spec,
        group: panelGroup,
        hitMesh: plateMesh,
        haloMat,
        basePos,
        explodeDir: new THREE.Vector3(
          Math.cos(angle) * (2.6 + (idx % 3) * 0.9),
          (idx % 2 === 0 ? 1 : -1) * (1.2 + (idx % 3) * 0.6),
          (Math.sin(angle) - 0.3) * 2.2
        ),
        explodeRot: new THREE.Vector3(
          (idx % 2 === 0 ? 1 : -1) * 1.4,
          (idx % 3 === 0 ? 1 : -1) * 1.8,
          (idx % 2 === 1 ? 1 : -1) * 1.1
        ),
        stagger: idx * 0.045,
        currentLift: 0,
        bounce: 0,
      });
    });

    // 3. Subtle Warm Brass & Sand Ambient Micro-Cubes (scoped strictly to Band 3 dock)
    const count = 18;
    this.cubeSeeds = [];
    const cubeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.45,
      metalness: 0.35,
      transparent: true,
      opacity: 0.32,
    });
    this.floatCubes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), cubeMat, count);
    const c1 = new THREE.Color(0xe5a00d);
    const c2 = new THREE.Color(0xd8c9a8);
    for (let i = 0; i < count; i++) {
      this.cubeSeeds.push({
        x: (Math.random() - 0.5) * 14,
        y: (Math.random() - 0.4) * 8,
        z: -2.2 - Math.random() * 5,
        speed: 0.3 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2,
      });
      this.floatCubes.setColorAt(i, i % 2 === 0 ? c1 : c2);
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
    for (const p of this.panels) {
      if (p.spec.id === partId || p.spec.caseId === partId) {
        p.bounce = 1.0;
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
    const lerp = 1 - Math.exp(-5.8 * dt);

    // Map normalized target screen anchor into world XY at z = 0
    const worldSpanX = isMobile ? 2.1 : 4.55;
    const worldSpanY = isMobile ? 2.8 : 2.55;
    const assembleLiftY = (1 - THREE.MathUtils.clamp(layout.explodeFactor, 0, 1)) * 0.22;
    const targetX = layout.targetNdcX * worldSpanX;
    const targetY = layout.targetNdcY * worldSpanY + assembleLiftY + Math.sin(elapsedSec * 1.2) * 0.06;

    this.currentPos.x += (targetX - this.currentPos.x) * lerp;
    this.currentPos.y += (targetY - this.currentPos.y) * lerp;
    this.currentPos.z += (0 - this.currentPos.z) * lerp;

    // Show the 3D ScrapZero table and ambient cubes strictly when anchored inside Band 3 (Proof of Work);
    // keeps Band 1 Hero, Band 2 Services, Band 4 Hiring Brief, and Band 5 Contact completely smudge-free.
    const dockPresence = 1 - THREE.MathUtils.smoothstep(layout.explodeFactor, 0.35, 0.78);
    const isDockActive = dockPresence > 0.02;
    this.assemblyRoot.visible = isDockActive;
    this.floatCubes.visible = isDockActive;

    const desiredScale = layout.scale * (isMobile ? 0.56 : 0.8) * (0.45 + 0.55 * dockPresence);
    this.currentScale += (desiredScale - this.currentScale) * lerp;
    this.currentYaw += (layout.yaw - this.currentYaw) * lerp;

    this.assemblyRoot.position.copy(this.currentPos);
    this.assemblyRoot.scale.setScalar(this.currentScale);
    this.assemblyRoot.rotation.set(0.68 + Math.sin(elapsedSec * 0.7) * 0.04, this.currentYaw, -0.06);

    // Shrink & spin stock tray smoothly as explodeFactor increases
    const e = THREE.MathUtils.clamp(layout.explodeFactor, 0, 1);
    const chassisScale = Math.max(0.001, 1 - e * 0.95);
    this.chassisGroup.scale.setScalar(chassisScale);
    this.chassisGroup.rotation.y = e * 1.4;
    this.chassisGroup.visible = chassisScale > 0.04;

    // Animate each 3D cut panel (assembled lift/bounce vs staggered 3D explosion)
    for (const p of this.panels) {
      const localE = THREE.MathUtils.clamp((e - p.stagger) / Math.max(0.25, 1 - p.stagger), 0, 1);
      const easeE = localE * localE * (3 - 2 * localE);

      const isActive =
        this.hoveredPartId === p.spec.id ||
        this.hoveredPartId === p.spec.caseId ||
        this.selectedPartId === p.spec.id ||
        this.selectedPartId === p.spec.caseId;

      p.bounce = Math.max(0, p.bounce - dt * 4.5);
      const bounceOffset = Math.sin(p.bounce * Math.PI) * -0.14;
      const desiredLift = (isActive && easeE < 0.2 ? 0.24 : 0) + bounceOffset;
      p.currentLift += (desiredLift - p.currentLift) * (1 - Math.exp(-12 * dt));

      p.group.position.set(
        p.basePos.x + p.explodeDir.x * easeE,
        p.basePos.y + p.currentLift + p.explodeDir.y * easeE + Math.sin(elapsedSec * 1.3 + p.stagger * 12) * 0.08 * easeE,
        p.basePos.z + p.explodeDir.z * easeE
      );

      p.group.rotation.set(
        p.explodeRot.x * easeE,
        p.explodeRot.y * easeE,
        p.explodeRot.z * easeE
      );

      const targetHalo = isActive && easeE < 0.25 ? 0.85 : 0;
      p.haloMat.opacity += (targetHalo - p.haloMat.opacity) * lerp;
    }

    // Parallax drifting cubes
    for (let i = 0; i < this.cubeSeeds.length; i++) {
      const seed = this.cubeSeeds[i];
      this.dummy.position.set(seed.x, seed.y + Math.sin(elapsedSec * seed.speed + seed.phase) * 0.3, seed.z);
      this.dummy.rotation.set(elapsedSec * seed.speed * 0.5, elapsedSec * seed.speed * 0.35, 0);
      this.dummy.updateMatrix();
      this.floatCubes.setMatrixAt(i, this.dummy.matrix);
    }
    this.floatCubes.instanceMatrix.needsUpdate = true;
  }

  public dispose(): void {
    disposeObject3D(this.group);
  }
}
