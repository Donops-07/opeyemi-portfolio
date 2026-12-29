/**
 * Resolves the API base URL from `VITE_API_BASE_URL` (for separate Vercel + Render deploys),
 * falling back to `/api/v1` so the local Vite proxy or same-origin rewrites work seamlessly.
 */
const RAW_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() ?? "";
export const API_BASE_URL = RAW_BASE ? RAW_BASE.replace(/\/+$/, "") : "/api/v1";

export function apiUrl(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE_URL}${normalized}`;
}
