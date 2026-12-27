import { useCallback, useEffect, useState } from "react";
import type { DevSystemSpec } from "../data/portfolio-content.js";

function readProjectSlug(specs: readonly DevSystemSpec[]): string | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get("project")?.trim().toLowerCase();
    if (!raw) return null;
    const match = specs.find((s) => s.slug.toLowerCase() === raw && Boolean(s.deepDive));
    return match ? match.slug : null;
  } catch {
    return null;
  }
}

function writeProjectSlug(slug: string | null): void {
  try {
    const url = new URL(window.location.href);
    url.pathname = "/";
    if (slug) {
      url.searchParams.set("persona", "developer");
      url.searchParams.set("project", slug);
      window.history.pushState({ persona: "developer", project: slug }, "", url.toString());
    } else {
      url.searchParams.delete("project");
      window.history.replaceState({ persona: "developer" }, "", url.toString());
    }
  } catch {
    // Ignore history API restrictions
  }
}

export interface UseProjectDeepDiveReturn {
  activeProject: DevSystemSpec | null;
  openDeepDive: (slug: string) => void;
  closeDeepDive: () => void;
}

/**
 * Syncs the Developer View's native <dialog> technical deep-dive state
 * with the `?persona=developer&project=<slug>` URL query parameter.
 */
export function useProjectDeepDiveParam(
  specs: readonly DevSystemSpec[]
): UseProjectDeepDiveReturn {
  const [selectedSlug, setSelectedSlug] = useState<string | null>(() => readProjectSlug(specs));

  useEffect(() => {
    const onPopState = () => {
      setSelectedSlug(readProjectSlug(specs));
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [specs]);

  const openDeepDive = useCallback(
    (slug: string) => {
      const valid = specs.find((s) => s.slug === slug && Boolean(s.deepDive));
      if (!valid) return;
      setSelectedSlug(valid.slug);
      writeProjectSlug(valid.slug);
    },
    [specs]
  );

  const closeDeepDive = useCallback(() => {
    setSelectedSlug(null);
    writeProjectSlug(null);
  }, []);

  const activeProject = selectedSlug
    ? specs.find((s) => s.slug === selectedSlug && Boolean(s.deepDive)) ?? null
    : null;

  return { activeProject, openDeepDive, closeDeepDive };
}
