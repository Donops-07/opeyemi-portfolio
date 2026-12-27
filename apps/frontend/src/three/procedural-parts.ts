import * as THREE from "three";

export function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  const r = Math.min(radius, width * 0.45, height * 0.45);

  s.moveTo(x + r, y);
  s.lineTo(x + width - r, y);
  s.quadraticCurveTo(x + width, y, x + width, y + r);
  s.lineTo(x + width, y + height - r);
  s.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  s.lineTo(x + r, y + height);
  s.quadraticCurveTo(x, y + height, x, y + height - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/**
 * Procedurally creates a beveled plate / slab / hardware chassis lying flat in XZ
 * with its bottom resting near y = 0 and top facing +Y.
 */
export function createBeveledPlateGeometry(
  width: number,
  depth: number,
  thickness: number,
  cornerRadius = 0.08,
  bevelSize = 0.03
): THREE.BufferGeometry {
  const shape = createRoundedRectShape(width, depth, cornerRadius);
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: bevelSize,
    bevelSize,
    bevelSegments: 3,
    curveSegments: 8,
  });
  // ExtrudeGeometry extrudes along +Z; rotate so extrusion stands along +Y
  geom.rotateX(-Math.PI / 2);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Procedurally creates a sculpted mechanical keycap geometry:
 * beveled rounded rectangle whose top face tapers inward by `taperRatio` (default 16%)
 * just like real PBT mechanical switches.
 */
export function createTaperedKeycapGeometry(
  sizeX = 0.72,
  sizeZ = 0.72,
  height = 0.34,
  cornerRadius = 0.09,
  taperRatio = 0.16
): THREE.BufferGeometry {
  const geom = createBeveledPlateGeometry(sizeX, sizeZ, height, cornerRadius, 0.035);
  const pos = geom.attributes.position as THREE.BufferAttribute;

  geom.computeBoundingBox();
  const minY = geom.boundingBox?.min.y ?? 0;
  const maxY = geom.boundingBox?.max.y ?? height;
  const spanY = Math.max(0.001, maxY - minY);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const normY = Math.max(0, Math.min(1, (y - minY) / spanY));
    const scale = 1 - taperRatio * normY;
    pos.setXYZ(i, x * scale, y - minY, z * scale);
  }

  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

/**
 * Generates a crisp 512x512 procedural CanvasTexture for 3D keycap / panel legends,
 * with optional centered SVG/data-URI tech stack logo.
 */
export function createLegendTexture(options: {
  title: string;
  sublabel?: string;
  cornerCode?: string;
  bgColor: string;
  fgColor: string;
  accentColor: string;
  borderColor?: string;
  iconDataUri?: string;
  isDisposed?: () => boolean;
}): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  const hasIcon = Boolean(options.iconDataUri);

  const paintBase = () => {
    ctx.fillStyle = options.bgColor;
    ctx.fillRect(0, 0, 512, 512);

    if (options.borderColor) {
      ctx.strokeStyle = options.borderColor;
      ctx.lineWidth = 10;
      ctx.strokeRect(16, 16, 480, 480);
    }

    // Subtle corner technical index
    if (options.cornerCode) {
      ctx.fillStyle = options.accentColor;
      ctx.font = '700 42px "JetBrains Mono", monospace';
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(options.cornerCode, 40, 38);
    }

    // Accent indicator dot top-right
    ctx.fillStyle = options.accentColor;
    ctx.fillRect(436, 42, 32, 32);

    // Main Legend (shifted lower when paired with a centered tech logo)
    ctx.fillStyle = options.fgColor;
    const baseSize = options.title.length > 7 ? 74 : options.title.length > 5 ? 90 : 108;
    const fontSize = hasIcon ? Math.round(baseSize * 0.72) : baseSize;
    ctx.font = `700 ${fontSize}px "Space Grotesk", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const titleY = hasIcon ? (options.sublabel ? 364 : 388) : options.sublabel ? 248 : 268;
    ctx.fillText(options.title, 256, titleY);

    // Sublabel
    if (options.sublabel) {
      ctx.fillStyle = options.accentColor;
      ctx.font = `600 ${hasIcon ? 36 : 44}px "JetBrains Mono", monospace`;
      ctx.fillText(options.sublabel, 256, hasIcon ? 430 : 372);
    }
  };

  paintBase();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;

  if (options.iconDataUri) {
    const img = new Image();
    img.onload = () => {
      if (options.isDisposed?.()) return;
      paintBase();
      const logoSize = 196;
      const logoX = (512 - logoSize) / 2;
      const logoY = 102;
      ctx.drawImage(img, logoX, logoY, logoSize, logoSize);
      texture.needsUpdate = true;
    };
    img.src = options.iconDataUri;
  }

  return texture;
}

/**
 * Generates a crisp procedural Polaroid cardstock caption strip texture.
 */
export function createPolaroidCaptionTexture(
  chapterCode: string,
  caption: string,
  accentHex: string
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#FCF7EC";
  ctx.fillRect(0, 0, 512, 128);

  ctx.fillStyle = accentHex;
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText(chapterCode, 24, 18);

  ctx.fillStyle = "#1B1714";
  ctx.font = '600 30px "Fraunces", Georgia, serif';
  ctx.fillText(caption, 24, 54);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a soft procedural under-keycap / under-panel neon glow halo texture
 * without needing expensive screen-space bloom passes.
 */
export function createGlowHaloTexture(rgbString: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createRadialGradient(64, 64, 16, 64, 64, 62);
  grad.addColorStop(0, `rgba(${rgbString}, 0.95)`);
  grad.addColorStop(0.55, `rgba(${rgbString}, 0.42)`);
  grad.addColorStop(1, `rgba(${rgbString}, 0.0)`);

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}
