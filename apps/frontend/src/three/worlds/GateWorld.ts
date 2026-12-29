import * as THREE from "three";
import type { ClientPersona } from "../../types/portfolio.js";
import { disposeObject3D } from "../dispose.js";
import {
  createBeveledPlateGeometry,
  createGlowHaloTexture,
  createLegendTexture,
  createTaperedKeycapGeometry,
} from "../procedural-parts.js";
import type { CenterpieceLayoutState, InteractiveWorldScene } from "./types.js";

/**
 * Landing Gate 3D World:
 * 3 tactile physical hardware tokens floating cleanly in the mid-ground
 * previewing each world (Client Brass Cut Plate, Developer Illuminated Key-Module,
 * Casual Framed Polaroid Slab) + subtle instanced drifting micro-cubes.
 */
export class GateWorld implements InteractiveWorldScene {
  private readonly group = new THREE.Group();
  private readonly tokens: Record<ClientPersona, THREE.Group>;
  private readonly cubes: THREE.InstancedMesh;
  private readonly cubeSeeds: Array<{ x: number; y: number; z: number; speed: number; phase: number }>;
  private readonly dummy = new THREE.Object3D();
  private previewPersona: ClientPersona | null = null;

  constructor() {
    this.group.name = "GateWorld";

    // 1. Client Token: Brushed Brass & Slate Precision Cut Tile
    const clientToken = new THREE.Group();
    const clientPlate = new THREE.Mesh(
      createBeveledPlateGeometry(1.15, 0.85, 0.14, 0.08, 0.025),
      new THREE.MeshStandardMaterial({ color: 0x1e2024, metalness: 0.78, roughness: 0.25 })
    );
    const clientLegend = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 0.66),
      new THREE.MeshBasicMaterial({
        map: createLegendTexture({
          title: "-34%",
          sublabel: "SCRAPZERO",
          cornerCode: "01",
          bgColor: "#141413",
          fgColor: "#F5EFE4",
          accentColor: "#E5A00D",
          borderColor: "#E5A00D",
        }),
      })
    );
    clientLegend.rotation.x = -Math.PI / 2;
    clientLegend.position.y = 0.178;
    const clientHalo = new THREE.Mesh(
      new THREE.PlaneGeometry(1.65, 1.35),
      new THREE.MeshBasicMaterial({
        map: createGlowHaloTexture("229, 160, 13"),
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
      })
    );
    clientHalo.rotation.x = -Math.PI / 2;
    clientHalo.position.y = -0.02;
    clientToken.add(clientPlate, clientLegend, clientHalo);
    clientToken.position.set(-3.4, -0.35, -1.6);
    clientToken.rotation.set(0.55, 0.42, -0.08);

    // 2. Developer Token: Sculpted Mechanical Key-Module
    const devToken = new THREE.Group();
    const devKeyGeom = createTaperedKeycapGeometry(0.95, 0.95, 0.44, 0.11, 0.16);
    devKeyGeom.computeBoundingBox();
    const devKeyTopY = (devKeyGeom.boundingBox?.max.y ?? 0.51) + 0.005;
    const devKey = new THREE.Mesh(
      devKeyGeom,
      new THREE.MeshStandardMaterial({ color: 0x14171c, metalness: 0.25, roughness: 0.36 })
    );
    const devLegend = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68, 0.68),
      new THREE.MeshBasicMaterial({
        map: createLegendTexture({
          title: "SYS",
          sublabel: "16 MODULES",
          cornerCode: "02",
          bgColor: "#12151A",
          fgColor: "#F2F1EC",
          accentColor: "#3BFF6F",
        }),
      })
    );
    devLegend.rotation.x = -Math.PI / 2;
    devLegend.position.y = devKeyTopY;
    const devHalo = new THREE.Mesh(
      new THREE.PlaneGeometry(1.65, 1.65),
      new THREE.MeshBasicMaterial({
        map: createGlowHaloTexture("59, 255, 111"),
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      })
    );
    devHalo.rotation.x = -Math.PI / 2;
    devHalo.position.y = -0.01;
    devToken.add(devKey, devLegend, devHalo);
    devToken.position.set(0, -0.1, -2.2);
    devToken.rotation.set(0.62, 0.15, 0);

    // 3. Casual Token: Beveled Cream Polaroid Frame
    const casualToken = new THREE.Group();
    const polaroidBase = new THREE.Mesh(
      createBeveledPlateGeometry(0.92, 1.12, 0.08, 0.05, 0.02),
      new THREE.MeshStandardMaterial({ color: 0xfcf7ec, metalness: 0.05, roughness: 0.38 })
    );
    const polaroidFace = new THREE.Mesh(
      new THREE.PlaneGeometry(0.76, 0.92),
      new THREE.MeshBasicMaterial({
        map: createLegendTexture({
          title: "STORY",
          sublabel: "4 CHAPTERS",
          cornerCode: "03",
          bgColor: "#FAF3E0",
          fgColor: "#1A1614",
          accentColor: "#E05A33",
          borderColor: "#E05A33",
        }),
      })
    );
    polaroidFace.rotation.x = -Math.PI / 2;
    polaroidFace.position.y = 0.105;
    const casualHalo = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 1.65),
      new THREE.MeshBasicMaterial({
        map: createGlowHaloTexture("224, 90, 51"),
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
      })
    );
    casualHalo.rotation.x = -Math.PI / 2;
    casualHalo.position.y = -0.02;
    casualToken.add(polaroidBase, polaroidFace, casualHalo);
    casualToken.position.set(3.4, -0.35, -1.6);
    casualToken.rotation.set(0.55, -0.42, 0.08);

    this.tokens = {
      client: clientToken,
      developer: devToken,
      casual: casualToken,
    };
    this.group.add(clientToken, devToken, casualToken);

    // 4. Instanced Drifting Micro-Cubes (Atmospheric Parallax Depth)
    const count = 28;
    this.cubeSeeds = [];
    const cubeGeom = new THREE.BoxGeometry(0.11, 0.11, 0.11);
    const cubeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.35,
      metalness: 0.2,
    });
    this.cubes = new THREE.InstancedMesh(cubeGeom, cubeMat, count);
    const accentColors = [
      new THREE.Color(0x3bff6f),
      new THREE.Color(0xe5a00d),
      new THREE.Color(0xe05a33),
      new THREE.Color(0x94a3b8),
    ];

    for (let i = 0; i < count; i++) {
      const seed = {
        x: (Math.random() - 0.5) * 14,
        y: (Math.random() - 0.4) * 7,
        z: -2.5 - Math.random() * 6,
        speed: 0.35 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
      };
      this.cubeSeeds.push(seed);
      this.cubes.setColorAt(i, accentColors[i % accentColors.length]);
    }
    this.group.add(this.cubes);
  }

  public mount(parent: THREE.Group): void {
    parent.add(this.group);
  }

  public getInteractables(): THREE.Object3D[] {
    return [];
  }

  public setHoveredPart(_partId: string | null): void {}
  public setSelectedPart(_partId: string | null): void {}
  public triggerPartBounce(_partId: string): void {}

  public setGatePreview(persona: ClientPersona | null): void {
    this.previewPersona = persona;
  }

  public update(
    elapsedSec: number,
    deltaSec: number,
    _layout: CenterpieceLayoutState,
    isMobile: boolean
  ): void {
    const dt = Math.min(deltaSec, 0.05);
    const lerp = 1 - Math.exp(-5.5 * dt);
    const spreadX = isMobile ? 1.55 : 3.55;

    const specs: Array<[ClientPersona, number, number, number, number]> = [
      ["client", -spreadX, -0.35, 0.42, 0],
      ["developer", 0, -0.05, 0.15, 2.1],
      ["casual", spreadX, -0.35, -0.42, 4.2],
    ];

    for (const [id, xPos, baseY, baseYaw, phase] of specs) {
      const tok = this.tokens[id];
      // Keep mobile Landing Gate clean without 3D tiles peeking behind stacked cards
      tok.visible = !isMobile;
      if (isMobile) continue;

      const active = this.previewPersona === id;
      const s = active ? 1.2 : this.previewPersona ? 0.86 : 1.0;
      tok.scale.lerp(new THREE.Vector3(s, s, s), lerp);
      tok.position.x += (xPos - tok.position.x) * lerp;
      const bob = Math.sin(elapsedSec * 1.45 + phase) * 0.12;
      tok.position.y += (baseY + bob + (active ? 0.28 : 0) - tok.position.y) * lerp;
      // Gentle yaw oscillation keeps every legend upright and readable (never flips upside down)
      const targetYaw = baseYaw + Math.sin(elapsedSec * (active ? 1.4 : 0.7) + phase) * 0.22;
      tok.rotation.y += (targetYaw - tok.rotation.y) * lerp;
    }

    for (let i = 0; i < this.cubeSeeds.length; i++) {
      const seed = this.cubeSeeds[i];
      this.dummy.position.set(
        seed.x,
        seed.y + Math.sin(elapsedSec * seed.speed + seed.phase) * 0.35,
        seed.z
      );
      this.dummy.rotation.set(
        elapsedSec * seed.speed * 0.6 + seed.phase,
        elapsedSec * seed.speed * 0.4,
        0
      );
      this.dummy.updateMatrix();
      this.cubes.setMatrixAt(i, this.dummy.matrix);
    }
    this.cubes.instanceMatrix.needsUpdate = true;
  }

  public dispose(): void {
    disposeObject3D(this.group);
  }
}
