import * as THREE from "three";

export class CameraRig {
  public readonly camera: THREE.PerspectiveCamera;

  private readonly targetPos = new THREE.Vector3(0, 1.3, 8.6);
  private readonly currentPos = new THREE.Vector3(0, 1.3, 8.6);
  private readonly targetLookAt = new THREE.Vector3(0, 0.2, 0);
  private readonly currentLookAt = new THREE.Vector3(0, 0.2, 0);

  private pointerX = 0;
  private pointerY = 0;
  private scrollProgress = 0;

  private viewportWidth = 1280;
  private viewportHeight = 720;
  private safeInsetLeft = 0;
  private safeInsetBottom = 0;

  constructor(width: number, height: number) {
    this.viewportWidth = Math.max(1, width);
    this.viewportHeight = Math.max(1, height);
    this.camera = new THREE.PerspectiveCamera(46, this.viewportWidth / this.viewportHeight, 0.1, 120);
    this.camera.position.copy(this.currentPos);
    this.camera.lookAt(this.currentLookAt);
  }

  public setViewport(width: number, height: number): void {
    this.viewportWidth = Math.max(1, width);
    this.viewportHeight = Math.max(1, height);
    this.camera.aspect = this.viewportWidth / this.viewportHeight;
    this.applyViewOffset();
  }

  /**
   * Compensates the 3D optical center when the morphing persona buttons dock
   * into the far-left desktop rail or far-bottom mobile app bar.
   */
  public setSafeInset(leftPx: number, bottomPx: number): void {
    if (this.safeInsetLeft === leftPx && this.safeInsetBottom === bottomPx) return;
    this.safeInsetLeft = Math.max(0, leftPx);
    this.safeInsetBottom = Math.max(0, bottomPx);
    this.applyViewOffset();
  }

  private applyViewOffset(): void {
    if (this.safeInsetLeft === 0 && this.safeInsetBottom === 0) {
      this.camera.clearViewOffset();
    } else {
      const offsetX = -this.safeInsetLeft * 0.5;
      const offsetY = this.safeInsetBottom * 0.5;
      this.camera.setViewOffset(
        this.viewportWidth,
        this.viewportHeight,
        offsetX,
        offsetY,
        this.viewportWidth,
        this.viewportHeight
      );
    }
    this.camera.updateProjectionMatrix();
  }

  public setTarget(pos: [number, number, number], lookAt: [number, number, number]): void {
    this.targetPos.set(pos[0], pos[1], pos[2]);
    this.targetLookAt.set(lookAt[0], lookAt[1], lookAt[2]);
  }

  public setPointer(ndcX: number, ndcY: number): void {
    this.pointerX = Math.max(-1, Math.min(1, ndcX));
    this.pointerY = Math.max(-1, Math.min(1, ndcY));
  }

  public setScrollProgress(progress: number): void {
    this.scrollProgress = Math.max(0, Math.min(1, progress));
  }

  public update(deltaSec: number): void {
    const dt = Math.min(deltaSec, 0.05);
    const smoothing = 1 - Math.exp(-4.2 * dt);

    // Subtle responsive parallax + gentle scroll elevation
    const desiredX = this.targetPos.x + this.pointerX * 0.55;
    const desiredY = this.targetPos.y + this.pointerY * 0.32 - this.scrollProgress * 0.45;
    const desiredZ = this.targetPos.z;

    this.currentPos.x += (desiredX - this.currentPos.x) * smoothing;
    this.currentPos.y += (desiredY - this.currentPos.y) * smoothing;
    this.currentPos.z += (desiredZ - this.currentPos.z) * smoothing;

    this.currentLookAt.lerp(this.targetLookAt, smoothing);

    this.camera.position.copy(this.currentPos);
    this.camera.lookAt(this.currentLookAt);
  }
}
