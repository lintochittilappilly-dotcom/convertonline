import { useEffect, useState } from "react";
import { API_BASE } from "./convert";
import type { Target } from "./data";

/**
 * What the conversion service can actually do on this machine.
 *
 * `unavailable` maps `category:target` — or `category:*` for a whole section —
 * to the reason that target cannot run. Targets missing from it are assumed to
 * work, so a service that is down or a failed fetch simply leaves the UI
 * optimistic and the request fails the way it always did.
 */
export type Capabilities = {
  engines: Record<string, { available: boolean; label: string }>;
  unavailable: Record<string, string>;
};

let request: Promise<Capabilities | null> | null = null;

export function loadCapabilities(): Promise<Capabilities | null> {
  if (!request) {
    request = fetch(`${API_BASE}/api/capabilities`)
      .then(async (response) => {
        if (!response.ok) return null;
        const data = (await response.json()) as Partial<Capabilities>;
        return {
          engines: data.engines ?? {},
          unavailable: data.unavailable ?? {},
        };
      })
      .catch(() => {
        request = null;
        return null;
      });
  }
  return request;
}

/**
 * Why `target` cannot run on this install, or null. Browser-side targets are
 * never blocked: a missing server engine says nothing about work the tab does.
 */
export function reasonFor(
  capabilities: Capabilities | null,
  category: string,
  target: Target,
): string | null {
  if (!capabilities || target.client) return null;
  const key = target.op ?? target.ext;
  return (
    capabilities.unavailable[`${category}:${key}`] ??
    capabilities.unavailable[`${category}:*`] ??
    null
  );
}

export function useCapabilities(): Capabilities | null {
  const [capabilities, setCapabilities] = useState<Capabilities | null>(null);

  useEffect(() => {
    let live = true;
    loadCapabilities().then((value) => {
      if (live) setCapabilities(value);
    });
    return () => {
      live = false;
    };
  }, []);

  return capabilities;
}
