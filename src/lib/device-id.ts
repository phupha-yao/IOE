const KEY = "ss_device_id";
const COOKIE = "ss_did";

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
  return match ? decodeURIComponent(match[1]) : null;
}

function writeCookie(name: string, value: string) {
  if (typeof document === "undefined") return;
  const oneYear = 60 * 60 * 24 * 365;
  document.cookie = `${name}=${encodeURIComponent(value)}; max-age=${oneYear}; path=/; SameSite=Lax`;
}

function uuid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  // RFC4122-ish fallback
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Anonymous, per-device identifier. Persists across reloads via localStorage
 * and is mirrored to a cookie for resilience. Browser-only.
 */
export function getDeviceId(): string {
  if (typeof window === "undefined") return "ssr";
  let id: string | null = null;
  try {
    id = localStorage.getItem(KEY);
  } catch {
    /* private mode etc. */
  }
  if (!id) id = readCookie(COOKIE);
  if (!id) {
    id = uuid();
    try {
      localStorage.setItem(KEY, id);
    } catch {
      /* noop */
    }
  }
  writeCookie(COOKIE, id);
  return id;
}