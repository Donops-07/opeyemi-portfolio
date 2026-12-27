import rawManifest from "./site-manifest.json" with { type: "json" };

export interface ManifestAnchor {
  id: string;
  selector: string;
  label: string;
}

export interface PersonaWeights {
  recruiter: number;
  developer: number;
  casual: number;
}

export interface ManifestRoute {
  id: string;
  path: string;
  title: string;
  description: string;
  anchors: ManifestAnchor[];
  personaWeights: PersonaWeights;
  keywords: string[];
}

export interface SiteManifest {
  $schema: string;
  version: string;
  routes: ManifestRoute[];
  globalAnchors: string[];
}

export const siteManifest = rawManifest as unknown as SiteManifest;

export const REGISTERED_ROUTES: readonly string[] = siteManifest.routes.map((r) => r.path);
export const REGISTERED_SELECTORS: readonly string[] = siteManifest.globalAnchors;

export function isValidRoute(route: string): boolean {
  if (!route) return false;
  return REGISTERED_ROUTES.includes(route);
}

export function isValidSelector(selector: string): boolean {
  if (!selector) return false;
  return REGISTERED_SELECTORS.includes(selector);
}

export function findRouteByPath(path: string): ManifestRoute | undefined {
  return siteManifest.routes.find((r) => r.path === path);
}
