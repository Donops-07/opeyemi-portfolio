import * as THREE from "three";
import { disposeObject3D } from "../dispose.js";
import type { CenterpieceLayoutState, InteractiveWorldScene } from "./types.js";

/**
 * Casual / Visitor Ambient Backdrop:
 * Subtle, low-distraction warm drifting ambient particles only.
 * All real photography stays crisp, flat, and grounded in the HTML editorial layout.
 */
export class CasualWorld implements InteractiveWorldScene {
  private readonly group = new THREE.Group();
  private readonly particles: THREE.InstancedMesh;
  private readonly seeds: Array<{
    x: number;
    y: number;
    z: number;
    scale: number;
    speed: number;
    phase: number;
  }> = [];
  private readonly dummy = new THREE.Object3D();

  constructor() {
    this.group.name = "CasualWorld";

    const count = 26;
    const geom = new THREE.OctahedronGeometry(0.08, 0);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.65,
      metalness: 0.05,
      transparent: true,
      opacity: 0.42,
    });
    this.particles = new THREE.InstancedMesh(geom, mat, count);

    const palette = [
      new THREE.Color(0xe05a33), // warm terracotta
      new THREE.Color(0x1f6e6a), // soft sage-teal
      new THREE.Color(0xd99b52), // muted amber
      new THREE.Color(0xd6cbb8), // warm parchment
    ];

    for (let i = 0; i < count; i++) {
      this.seeds.push({
        x: (Math.random() - 0.5) * 15,
        y: (Math.random() - 0.5) * 9,
        z: -3.2 - Math.random() * 5.5,
        scale: 0.55 + Math.random() * 0.85,
        speed: 0.18 + Math.random() * 0.28,
        phase: Math.random() * Math.PI * 2,
      });
      this.particles.setColorAt(i, palette[i % palette.length]);
    }

    this.group.add(this.particles);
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

  public update(
    elapsedSec: number,
    _deltaSec: number,
    _layout: CenterpieceLayoutState,
    _isMobile: boolean
  ): void {
    for (let i = 0; i < this.seeds.length; i++) {
      const s = this.seeds[i];
      this.dummy.position.set(
        s.x + Math.cos(elapsedSec * s.speed * 0.6 + s.phase) * 0.28,
        s.y + Math.sin(elapsedSec * s.speed + s.phase) * 0.36,
        s.z
      );
      this.dummy.rotation.set(
        elapsedSec * s.speed * 0.35 + s.phase,
        elapsedSec * s.speed * 0.25,
        0
      );
      this.dummy.scale.setScalar(s.scale);
      this.dummy.updateMatrix();
      this.particles.setMatrixAt(i, this.dummy.matrix);
    }
    this.particles.instanceMatrix.needsUpdate = true;
  }

  public dispose(): void {
    disposeObject3D(this.group);
  }
}
