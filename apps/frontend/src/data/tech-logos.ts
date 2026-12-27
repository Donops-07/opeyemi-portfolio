/**
 * Self-contained, offline-safe vector tech stack logos for the 16-Module Systems Deck
 * (shared by both 3D WebGL CanvasTexture keycaps and 2D fallback keycaps).
 */
export const TECH_LOGO_SVGS: Record<string, string> = {
  "key-three": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
    <polygon points="32,8 56,52 8,52" stroke="#3BFF6F" stroke-width="4" stroke-linejoin="round"/>
    <polygon points="32,20 44,44 20,44" stroke="#F2F1EC" stroke-width="3" stroke-linejoin="round"/>
    <line x1="32" y1="8" x2="32" y2="44" stroke="#3BFF6F" stroke-width="2.5"/>
  </svg>`,

  "key-webgl": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
    <polygon points="32,8 54,22 46,52 18,52 10,22" stroke="#38E8FF" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M16 36 C22 26, 28 42, 34 32 C40 22, 46 38, 50 30" stroke="#F2F1EC" stroke-width="3.5" stroke-linecap="round"/>
  </svg>`,

  "key-react": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
    <circle cx="32" cy="32" r="5.5" fill="#38E8FF"/>
    <ellipse cx="32" cy="32" rx="24" ry="9.5" stroke="#38E8FF" stroke-width="3"/>
    <ellipse cx="32" cy="32" rx="24" ry="9.5" transform="rotate(60 32 32)" stroke="#38E8FF" stroke-width="3"/>
    <ellipse cx="32" cy="32" rx="24" ry="9.5" transform="rotate(120 32 32)" stroke="#38E8FF" stroke-width="3"/>
  </svg>`,

  "key-ts": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
    <rect x="8" y="8" width="48" height="48" rx="8" fill="#3178C6" stroke="#93C5FD" stroke-width="2.5"/>
    <path d="M16 27 H34 M25 27 V48" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"/>
    <path d="M47 29 C44 26 37 26 37 32 C37 38 48 36 48 43 C48 48 40 49 36 46" stroke="#FFFFFF" stroke-width="4.5" stroke-linecap="round"/>
  </svg>`,

  "key-node": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
    <polygon points="32,7 54,19.5 54,44.5 32,57 10,44.5 10,19.5" stroke="#3BFF6F" stroke-width="4" fill="#132F22"/>
    <path d="M24 41 V23 L40 41 V23" stroke="#ECFDF5" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,

  "key-piscina": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
    <circle cx="16" cy="18" r="6" fill="#0B0C0E"/>
    <circle cx="16" cy="32" r="6" fill="#0B0C0E"/>
    <circle cx="16" cy="46" r="6" fill="#0B0C0E"/>
    <path d="M24 18 H46 M24 32 H52 M24 46 H46" stroke="#0B0C0E" stroke-width="4.5" stroke-linecap="round"/>
    <polyline points="44,24 53,32 44,40" stroke="#0B0C0E" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,

  "key-express": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
    <rect x="8" y="14" width="48" height="36" rx="6" stroke="#3BFF6F" stroke-width="3"/>
    <path d="M16 32 H30 C30 25 16 25 16 33 C16 40 28 40 30 37" stroke="#F2F1EC" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M36 25 L48 39 M48 25 L36 39" stroke="#3BFF6F" stroke-width="4" stroke-linecap="round"/>
  </svg>`,

  "key-zod": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
    <polygon points="32,8 54,24 44,54 20,54 10,24" stroke="#38E8FF" stroke-width="3.5" fill="#10223D"/>
    <path d="M21 25 H43 L22 43 H43" stroke="#E2E8F0" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,

  "key-redis": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
    <polygon points="32,12 54,22 32,32 10,22" fill="#FB7185" stroke="#FEE2E2" stroke-width="2"/>
    <polyline points="10,32 32,42 54,32" stroke="#FEE2E2" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    <polyline points="10,42 32,52 54,42" stroke="#FB7185" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,

  "key-mongo": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
    <path d="M32 8 C44 20 46 38 32 52 C18 38 20 20 32 8 Z" fill="#22C55E" stroke="#DCFCE7" stroke-width="2.5"/>
    <line x1="32" y1="14" x2="32" y2="57" stroke="#DCFCE7" stroke-width="3" stroke-linecap="round"/>
  </svg>`,

  "key-postgres": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
    <ellipse cx="32" cy="18" rx="18" ry="8" fill="#336791" stroke="#0B0C0E" stroke-width="3"/>
    <path d="M14 18 V44 C14 49 22 53 32 53 C42 53 50 49 50 44 V18" fill="#336791" stroke="#0B0C0E" stroke-width="3"/>
    <path d="M14 31 C14 36 22 40 32 40 C42 40 50 36 50 31" stroke="#FFFFFF" stroke-width="2.5"/>
    <polygon points="35,23 27,36 33,36 30,47 39,34 33,34" fill="#3BFF6F"/>
  </svg>`,

  "key-rag": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
    <circle cx="16" cy="20" r="6" stroke="#38E8FF" stroke-width="3.5"/>
    <circle cx="16" cy="44" r="6" stroke="#38E8FF" stroke-width="3.5"/>
    <circle cx="48" cy="32" r="8" fill="#38E8FF"/>
    <line x1="22" y1="22" x2="41" y2="30" stroke="#CFFAFE" stroke-width="3"/>
    <line x1="22" y1="42" x2="41" y2="34" stroke="#CFFAFE" stroke-width="3"/>
  </svg>`,

  "key-ast": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
    <circle cx="32" cy="14" r="6" fill="#C084FC"/>
    <circle cx="16" cy="46" r="6" stroke="#F3E8FF" stroke-width="3.5"/>
    <circle cx="48" cy="46" r="6" stroke="#F3E8FF" stroke-width="3.5"/>
    <path d="M32 20 V30 L16 40 M32 30 L48 40" stroke="#C084FC" stroke-width="3.5" stroke-linecap="round"/>
  </svg>`,

  "key-pow": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
    <rect x="14" y="28" width="36" height="24" rx="5" stroke="#3BFF6F" stroke-width="3.5" fill="#14181D"/>
    <path d="M22 28 V20 C22 14 42 14 42 20 V28" stroke="#F2F1EC" stroke-width="3.5"/>
    <circle cx="32" cy="40" r="4" fill="#3BFF6F"/>
  </svg>`,

  "key-qstash": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
    <rect x="10" y="14" width="14" height="36" rx="3" stroke="#A78BFA" stroke-width="3"/>
    <polygon points="40,12 29,33 37,33 33,52 49,28 40,28" fill="#A78BFA" stroke="#EDE9FE" stroke-width="2"/>
  </svg>`,

  "key-gemini": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
    <path d="M32 8 C34 24 40 30 56 32 C40 34 34 40 32 56 C30 40 24 34 8 32 C24 30 30 24 32 8 Z" fill="#38E8FF" stroke="#E0F2FE" stroke-width="2.5"/>
  </svg>`,
};

export function getTechLogoDataUri(id: string): string | null {
  const svg = TECH_LOGO_SVGS[id];
  if (!svg) return null;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
