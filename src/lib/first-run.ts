const KEY = "ss_seen_intro";

export function hasSeenIntro(): boolean {
  if (typeof window === "undefined") return true;
  try { return localStorage.getItem(KEY) === "1"; } catch { return true; }
}

export function markIntroSeen() {
  if (typeof window === "undefined") return;
  try { localStorage.setItem(KEY, "1"); } catch { /* noop */ }
}