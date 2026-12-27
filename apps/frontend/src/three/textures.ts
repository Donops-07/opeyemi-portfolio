import * as THREE from "three";

/**
 * Loads an image URL, downscales it on an offscreen canvas to at most `maxDim`
 * on its longest edge (preventing 4K portrait OOM on mobile GPUs), and returns
 * a color-managed THREE.CanvasTexture. Supports AbortSignal so rapid persona
 * switches never upload orphaned textures to VRAM.
 */
export function loadDownscaledTexture(
  url: string,
  maxDim = 1024,
  signal?: AbortSignal
): Promise<THREE.CanvasTexture> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new Error("ABORTED"));
      return;
    }

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";

    const cleanup = () => {
      img.onload = null;
      img.onerror = null;
    };

    const onAbort = () => {
      cleanup();
      reject(new Error("ABORTED"));
    };

    signal?.addEventListener("abort", onAbort, { once: true });

    img.onload = () => {
      signal?.removeEventListener("abort", onAbort);
      cleanup();
      if (signal?.aborted) {
        reject(new Error("ABORTED"));
        return;
      }

      const srcW = Math.max(1, img.naturalWidth || img.width);
      const srcH = Math.max(1, img.naturalHeight || img.height);
      const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
      const dstW = Math.max(1, Math.round(srcW * scale));
      const dstH = Math.max(1, Math.round(srcH * scale));

      const canvas = document.createElement("canvas");
      canvas.width = dstW;
      canvas.height = dstH;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("CANVAS_2D_UNAVAILABLE"));
        return;
      }

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, 0, 0, dstW, dstH);

      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.generateMipmaps = true;
      texture.needsUpdate = true;
      resolve(texture);
    };

    img.onerror = () => {
      signal?.removeEventListener("abort", onAbort);
      cleanup();
      reject(new Error(`TEXTURE_LOAD_FAILED:${url}`));
    };

    img.src = url;
  });
}
