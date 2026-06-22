// Tiny client-only helpers to make the rating flow feel alive:
// haptics, a synthesised UI tick (no audio asset), mischievous quips,
// and a rare surprise reward roll.

import type { DimKey } from "./dimensions";
import { haptic as iosHaptic } from "ios-haptics";

const SOUND_STORAGE_KEY = "sensory-scout:sound-enabled";
const soundListeners = new Set<() => void>();

export function isSoundEnabled() {
  if (typeof window === "undefined") return true;
  return window.localStorage.getItem(SOUND_STORAGE_KEY) !== "false";
}

export function setSoundEnabled(enabled: boolean) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(SOUND_STORAGE_KEY, String(enabled));
  soundListeners.forEach((listener) => listener());
}

export function subscribeToSoundPreference(listener: () => void) {
  soundListeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === SOUND_STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    soundListeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

// ── Haptics ────────────────────────────────────────────────────────────
// iPhone: `ios-haptics` (the `<input switch>` Taptic trick, kept rendered
// off-screen so iOS actually fires it). Android: navigator.vibrate with
// tuned patterns. Note: Apple patched the iOS trick in iOS 26.5+, so on
// fully updated iPhones programmatic haptics are no longer possible.
type HapticKind = "tap" | "select" | "advance" | "submit" | "slam" | "bonus";

// Android vibrate patterns (ms on/off pairs)
const VIBE: Record<HapticKind, number[]> = {
  tap:     [15],
  select:  [8],
  advance: [25],
  submit:  [30, 60, 40],
  slam:    [45],
  bonus:   [20, 60, 30, 60, 45],
};

const canVibrate = () =>
  typeof navigator !== "undefined" && typeof navigator.vibrate === "function";

export function haptic(kind: HapticKind) {
  if (typeof window === "undefined") return;
  try {
    if (canVibrate()) {
      // Android (and any browser with the Vibration API)
      navigator.vibrate(VIBE[kind]);
    } else {
      // iOS Safari: synchronous switch-toggle trick (must run inside the
      // user gesture). Map kinds onto single/double/triple ticks.
      if (kind === "tap" || kind === "select" || kind === "advance") iosHaptic();
      else if (kind === "submit" || kind === "slam") iosHaptic.confirm();
      else iosHaptic.error();
    }
  } catch { /* noop */ }
}

// ── UI ticks (WebAudio, no asset loading) ──────────────────────────────
let ctx: AudioContext | null = null;
function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!isSoundEnabled()) return null;
  if (ctx) return ctx;
  const Ctor = (window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext);
  if (!Ctor) return null;
  try { ctx = new Ctor(); } catch { ctx = null; }
  return ctx;
}
type TickKind = "tap" | "select" | "advance" | "submit" | "bonus";
const TONE: Record<TickKind, { f: number; d: number; g: number; type: OscillatorType }> = {
  tap:     { f: 720,  d: 0.04, g: 0.05, type: "triangle" },
  select:  { f: 980,  d: 0.06, g: 0.07, type: "triangle" },
  advance: { f: 540,  d: 0.09, g: 0.06, type: "sine" },
  submit:  { f: 660,  d: 0.18, g: 0.08, type: "sine" },
  bonus:   { f: 1320, d: 0.22, g: 0.09, type: "triangle" },
};
export function tick(kind: TickKind) {
  const c = getCtx();
  if (!c) return;
  if (c.state === "suspended") c.resume().catch(() => {});
  const { f, d, g, type } = TONE[kind];
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f, c.currentTime);
  if (kind === "bonus") osc.frequency.exponentialRampToValueAtTime(f * 1.5, c.currentTime + d);
  gain.gain.setValueAtTime(0.0001, c.currentTime);
  gain.gain.exponentialRampToValueAtTime(g, c.currentTime + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + d);
  osc.connect(gain).connect(c.destination);
  osc.start();
  osc.stop(c.currentTime + d + 0.02);
}

// ── Paper sounds (filtered-noise WebAudio synths) ──────────────────────
function makeNoiseBuffer(c: AudioContext, seconds: number): AudioBuffer {
  const len = Math.max(1, Math.floor(c.sampleRate * seconds));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

// Short, dry fingertip-on-paper brush. ~70ms.
export function paper() {
  const c = getCtx();
  if (!c) return;
  if (c.state === "suspended") c.resume().catch(() => {});
  const dur = 0.11;
  const src = c.createBufferSource();
  src.buffer = makeNoiseBuffer(c, dur);
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.setValueAtTime(2600, c.currentTime);
  bp.Q.setValueAtTime(0.7, c.currentTime);
  const hp = c.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 900;
  const gain = c.createGain();
  gain.gain.setValueAtTime(0.0001, c.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.7, c.currentTime + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
  src.connect(bp).connect(hp).connect(gain).connect(c.destination);
  src.start();
  src.stop(c.currentTime + dur + 0.02);
}

// Card whoosh: noise with a downward bandpass sweep. ~200ms.
export function swoop() {
  const c = getCtx();
  if (!c) return;
  if (c.state === "suspended") c.resume().catch(() => {});
  const dur = 0.28;
  const t0 = c.currentTime;
  const src = c.createBufferSource();
  src.buffer = makeNoiseBuffer(c, dur);
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.Q.setValueAtTime(0.6, t0);
  bp.frequency.setValueAtTime(3200, t0);
  bp.frequency.exponentialRampToValueAtTime(420, t0 + dur);
  const gain = c.createGain();
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(0.65, t0 + 0.05);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(bp).connect(gain).connect(c.destination);
  src.start(t0);
  src.stop(t0 + dur + 0.02);
}

export function pulse(kind: TickKind) {
  tick(kind);
  haptic(kind === "tap" ? "tap" : kind === "select" ? "select" : kind === "bonus" ? "bonus" : "advance");
}

export function stampReward(isFirstStamp: boolean, hasBonus: boolean) {
  if (hasBonus) {
    tick("bonus");
    haptic("bonus");
    return;
  }
  if (isFirstStamp) {
    tick("submit");
    window.setTimeout(() => tick("bonus"), 120);
    haptic("bonus");
    return;
  }
  tick("submit");
  haptic("slam");
}

// ── Mischievous quips (per dimension × value) ──────────────────────────
export const QUIPS: Record<DimKey, [string, string, string, string, string]> = {
  noise: [
    "Tomb-quiet. Even pencils are whispering.",
    "Library-hum. Hear someone unwrap a sweet from across the room.",
    "Polite chatter. The vibe is allowed.",
    "Loud-ish. Two conversations fighting for airspace.",
    "Audio chaos. Bring earplugs and grievances.",
  ],
  light: [
    "Cave mode. Bring a torch and a sense of mystery.",
    "Candle-lit. Romantic. Borderline unsafe.",
    "Goldilocks lumens — no notes.",
    "Spotlight on you. Performance review vibes.",
    "Surface-of-the-sun bright. Squint and survive.",
  ],
  crowd: [
    "Ghost town. You and the radiator.",
    "Sparse. Plenty of pew.",
    "A respectable hum of humans.",
    "Elbow politics. Pick your seat with intent.",
    "Sardine tin. Negotiate every breath.",
  ],
  temp: [
    "Arctic. Your coat stays on.",
    "Cool. A cardigan situation.",
    "Perfect — barely registers.",
    "Warm. The radiator is showing off.",
    "Greenhouse. Plants thriving, humans melting.",
  ],
};

// ── Surprise reward ────────────────────────────────────────────────────
export type Surprise =
  | { kind: "bonus"; points: number; line: string }
  | { kind: "streak"; line: string }
  | null;

const BONUS_LINES = [
  "Lucky postmark — bonus points!",
  "The archivist nods approvingly.",
  "Sealed in wax. Double-stamped.",
  "Found a gold leaf in the inkwell.",
  "A pigeon delivered express bonus mail.",
];
// ~1 in 5 ratings get a small surprise. Deterministic per (slug, elapsedMs)
// would be nicer, but simple random keeps the mischief honest.
export function rollSurprise(): Surprise {
  if (Math.random() < 0.2) {
    const points = 5;
    const line = BONUS_LINES[Math.floor(Math.random() * BONUS_LINES.length)];
    return { kind: "bonus", points, line };
  }
  return null;
}
