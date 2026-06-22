import { useEffect, useState } from "react";

export type RatingLayout = "chips" | "slider" | "wheel" | "swipe" | "pad";
export const RATING_LAYOUTS: RatingLayout[] = ["chips", "slider", "wheel", "swipe", "pad"];

const KEY = "ss_tweaks";

type Tweaks = { layout: RatingLayout };
const DEFAULTS: Tweaks = { layout: "chips" };

function read(): Tweaks {
  if (typeof window === "undefined") return DEFAULTS;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULTS;
    const parsed = JSON.parse(raw) as Partial<Tweaks>;
    return {
      layout:
        parsed.layout && RATING_LAYOUTS.includes(parsed.layout)
          ? parsed.layout
          : DEFAULTS.layout,
    };
  } catch {
    return DEFAULTS;
  }
}

export function useTweaks() {
  const [tweaks, setTweaks] = useState<Tweaks>(DEFAULTS);

  useEffect(() => {
    setTweaks(read());
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) setTweaks(read());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const update = (patch: Partial<Tweaks>) => {
    setTweaks((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        /* noop */
      }
      return next;
    });
  };

  return { tweaks, update };
}

export function tweaksVisible(): boolean {
  if (typeof window === "undefined") return false;
  const url = new URL(window.location.href);
  if (url.searchParams.get("tweaks") === "1") return true;
  return import.meta.env.DEV;
}