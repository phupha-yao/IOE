import { useEffect, useRef } from "react";

type DMEWithPermission = typeof DeviceMotionEvent & {
  requestPermission?: () => Promise<"granted" | "denied">;
};

// Returns a one-time permission requester (iOS Safari needs a user gesture).
export function requestShakePermission(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  const DME = (window as unknown as { DeviceMotionEvent?: DMEWithPermission })
    .DeviceMotionEvent;
  if (!DME) return Promise.resolve(false);
  if (typeof DME.requestPermission === "function") {
    return DME.requestPermission()
      .then((r) => r === "granted")
      .catch(() => false);
  }
  return Promise.resolve(true);
}

type Opts = {
  enabled?: boolean;
  threshold?: number;    // jolt magnitude (m/s^2) above gravity baseline
  jolts?: number;         // jolts required inside windowMs
  windowMs?: number;
  cooldownMs?: number;
};

export function useShake(onShake: () => void, opts: Opts = {}) {
  const {
    enabled = true,
    threshold = 16,
    jolts = 3,
    windowMs = 1200,
    cooldownMs = 2500,
  } = opts;
  const cbRef = useRef(onShake);
  cbRef.current = onShake;

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;
    if (typeof window.DeviceMotionEvent === "undefined") return;

    let lastMag = 0;
    let lastJolt = 0;
    const recent: number[] = [];
    let coolingUntil = 0;

    const onMotion = (e: DeviceMotionEvent) => {
      const a = e.accelerationIncludingGravity || e.acceleration;
      if (!a || a.x == null || a.y == null || a.z == null) return;
      const mag = Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z);
      const delta = Math.abs(mag - lastMag);
      lastMag = mag;
      const now = Date.now();
      if (now < coolingUntil) return;
      if (delta > threshold && now - lastJolt > 80) {
        lastJolt = now;
        recent.push(now);
        while (recent.length && now - recent[0] > windowMs) recent.shift();
        if (recent.length >= jolts) {
          recent.length = 0;
          coolingUntil = now + cooldownMs;
          try { cbRef.current(); } catch { /* noop */ }
        }
      }
    };

    window.addEventListener("devicemotion", onMotion);
    return () => window.removeEventListener("devicemotion", onMotion);
  }, [enabled, threshold, jolts, windowMs, cooldownMs]);
}