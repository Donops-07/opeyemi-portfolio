import * as THREE from "three";

const TEXTURE_SLOTS = [
  "map",
  "normalMap",
  "roughnessMap",
  "metalnessMap",
  "emissiveMap",
  "aoMap",
  "alphaMap",
  "bumpMap",
  "envMap",
] as const;

function disposeMaterial(material: THREE.Material): void {
  const matRecord = material as unknown as Record<string, unknown>;
  for (const slot of TEXTURE_SLOTS) {
    const tex = matRecord[slot];
    if (tex && tex instanceof THREE.Texture) {
      tex.dispose();
    }
  }
  material.dispose();
}

/**
 * Deterministically traverses any Three.js Object3D hierarchy and releases
 * every BufferGeometry, Material, and Texture from GPU memory.
 * Prevents VRAM leaks when switching between Client, Developer, and Casual worlds.
 */
export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const meshLike = obj as THREE.Mesh | THREE.Line | THREE.Points;

    if (meshLike.geometry && typeof meshLike.geometry.dispose === "function") {
      meshLike.geometry.dispose();
    }

    const material = meshLike.material;
    if (Array.isArray(material)) {
      for (const m of material) {
        disposeMaterial(m);
      }
    } else if (material) {
      disposeMaterial(material);
    }
  });

  if (root.parent) {
    root.parent.remove(root);
  }
  root.clear();
}
