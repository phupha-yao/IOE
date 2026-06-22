import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ChipsLayout } from "./ChipsLayout";
import { SliderLayout } from "./SliderLayout";
import { WheelLayout } from "./WheelLayout";
import { SwipeLayout } from "./SwipeLayout";
import { PadLayout } from "./PadLayout";
import { StampMark } from "./StampMark";
import { StampSticker } from "./StampSticker";
import { StickerReveal } from "./StickerReveal";
import { getDeviceId } from "@/lib/device-id";
import { submitRating, markPassportSeen, getStampProgress } from "@/lib/ratings.functions";
import { useTweaks, tweaksVisible, RATING_LAYOUTS, type RatingLayout } from "@/lib/tweaks";
import { DIMENSIONS, type DimKey, toneSurface } from "@/lib/dimensions";
import { pulse, rollSurprise, stampReward, type Surprise } from "@/lib/fun";
import { getKindQuestion, type KindQuestion, type Chip } from "@/lib/space-kinds";
import { rarityFor, rarityLabel, nextRarityAt } from "@/lib/rarity";
import { computeStickers, type Sticker } from "@/lib/stickers";
import { toast } from "sonner";
import { BugReportButton } from "./FeedbackWidget";

type Space = { slug: string; name: string; zone: string; accentHue: number };

const RATINGS_PER_STAMP = 1;

/* Extended riso palette — rotate through these for variety. All AAA on ink. */
const RISO_PALETTE = [
  "var(--riso-tangerine)",
  "var(--riso-butter)",
  "var(--riso-lime)",
  "var(--riso-sky)",
  "var(--riso-lilac)",
  "var(--riso-bubblegum)",
  "var(--riso-cecily)",
  "var(--riso-sweetpea)",
  "var(--riso-freshdill)",
  "var(--riso-zinnia)",
  "var(--riso-apricot)",
];
const hashStr = (s: string) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
};
/* Stable per-(slug, step) so the same screen always looks the same. */
const risoFor = (slug: string, step: number) =>
  RISO_PALETTE[(hashStr(slug) + step * 7) % RISO_PALETTE.length];

export function RatingShell({ space, priorCount }: { space: Space; priorCount: number }) {
  const navigate = useNavigate();
  const { tweaks, update } = useTweaks();
  const layout = tweaks.layout;
  const showTweaks = tweaksVisible();
  const isPad = layout === "pad";
  const kindQuestion: KindQuestion | null = getKindQuestion(space.slug);
  const hasKind = !!kindQuestion;
  const activeDims = DIMENSIONS;
  const lastSensoryStep = activeDims.length - 1;

  const [step, setStep] = useState(0);
  // Sub-step between sensory (step 3) and note (step 4) for the kind question.
  const [kindStep, setKindStep] = useState(false);
  const [extraFlags, setExtraFlags] = useState<string[]>([]);
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  const [vals, setVals] = useState<Record<DimKey, number | null>>({
    noise: null, light: null, crowd: null, temp: null,
  });
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [surprise, setSurprise] = useState<Surprise>(null);
  const [earnedStickers, setEarnedStickers] = useState<Sticker[]>([]);
  const [revealIdx, setRevealIdx] = useState(0);
  const startedAt = useRef<number>(Date.now());
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Steps: non-pad 0..lastSensoryStep sensory, [kind?], 4 note, 5 confirmation.
  // Pad: 0 pad, [kind?], 4 note, 5 confirmation.
  const total = (isPad ? 2 : activeDims.length + 1) + (hasKind ? 1 : 0);
  const displayStep = (() => {
    if (isPad) {
      if (step === 0) return 1;
      if (kindStep) return 2;
      return hasKind ? 3 : 2; // note
    }
    if (step <= lastSensoryStep) return step + 1;
    if (kindStep) return activeDims.length + 1;
    return hasKind ? activeDims.length + 2 : activeDims.length + 1;
  })();

  const clearAdvance = () => {
    if (advanceTimer.current) { clearTimeout(advanceTimer.current); advanceTimer.current = null; }
  };

  const setValue = (key: DimKey, v: number) => {
    setVals((prev) => ({ ...prev, [key]: v }));
    if (isPad) return;
    // All sensory layouts now use a manual Next button — no auto-advance.
    clearAdvance();
  };

  useEffect(() => () => clearAdvance(), []);

  const goBack = () => {
    clearAdvance();
    if (kindStep) {
      setKindStep(false);
      if (isPad) setStep(0);
      return;
    }
    if (step === 0) { history.back(); return; }
    if (isPad) {
      if (step === 4) {
        if (hasKind) { setKindStep(true); }
        else { setStep(0); }
      }
      return;
    }
    if (step === 4 && hasKind) {
      setKindStep(true);
      return;
    }
    setStep((s) => s - 1);
  };

  const submit = async () => {
    clearAdvance();
    setSubmitting(true);
    setError(null);
    try {
      const result = await submitRating({
        data: {
          spaceSlug: space.slug,
          deviceId: getDeviceId(),
          noise: vals.noise, light: vals.light, crowd: vals.crowd, temp: vals.temp,
          flags: extraFlags.slice(0, 24),
          note: note.trim() || null,
          partial: false,
          elapsedMs: Date.now() - startedAt.current,
          layout,
        },
      });
      const s = rollSurprise();
      setSurprise(s);
      stampReward(priorCount === 0, s?.kind === "bonus");
      setStep(5);
      // Fetch fresh progress so we can surface badges earned for this stamp.
      getStampProgress({ data: { deviceId: getDeviceId() } })
        .then((d) => {
          const me = d.stamps.find((x) => x.slug === space.slug);
          if (!me) return;
          const earned = computeStickers({
              landmark: me.landmark,
              explorer: me.explorer,
              firstRater: me.firstRater,
              secretFind: me.secretFind,
              philatelist: me.philatelist,
              master: me.master,
            }).slice(0, 3);
          setEarnedStickers(earned);
          setRevealIdx(0);
        })
        .catch(() => { /* noop */ });
      toast.success(
        result.countedPublicly
          ? "Rating saved. Thanks!"
          : "Rating saved. This repeat won't change the public summary.",
      );
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Could not save rating";
      setError(msg);
      toast.error("Could not save rating", { description: msg });
    } finally {
      setSubmitting(false);
    }
  };

  // ── Confirmation: stamp slam ──
  if (step === 5) {
    const newCount = priorCount + 1;
    const elapsedSec = Math.max(1, Math.round((Date.now() - startedAt.current) / 1000));
    const bg = risoFor(space.slug, 6);
    // v2 confetti: 16 bits, 4 colors cycling, 3 shape variants
    const confettiColors = [
      "var(--riso-tangerine)", "var(--riso-lime)",
      "var(--riso-butter)", "var(--riso-bubblegum)",
    ];
    return (
      <div className="relative min-h-dvh overflow-hidden" style={{ background: bg }}>
        {/* Subtle halftone wash, top to bottom */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "radial-gradient(rgba(26,22,19,0.75) 1px, transparent 1.4px)",
            backgroundSize: "9px 9px",
            opacity: 0.18,
            WebkitMaskImage:
              "linear-gradient(to bottom, rgba(0,0,0,0.95), rgba(0,0,0,0) 85%)",
            maskImage:
              "linear-gradient(to bottom, rgba(0,0,0,0.95), rgba(0,0,0,0) 85%)",
          }}
        />
        <div className="relative mx-auto flex min-h-dvh max-w-md flex-col items-center px-6 pt-8 pb-10 text-center" style={{ color: "var(--riso-ink)" }}>
          {/* Postmark pill */}
          <span
            className="inline-flex items-center rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-widest"
            style={{ background: "var(--riso-ink)", color: "var(--color-monk-paper)" }}
          >
            Stamped in {elapsedSec}s
          </span>

          {/* Headline */}
          <h1
            className="mt-3 text-[44px] leading-[0.95] tracking-tight"
            style={{ fontFamily: "var(--font-display)", fontWeight: 800, color: "var(--riso-ink)" }}
          >
            Stamped,<br />sealed,<br />sent.
          </h1>

          <div className="relative mt-auto flex items-center justify-center" style={{ width: 280, height: 280 }}>
            {surprise?.kind === "bonus" && (
              <span
                className="anim-bubble-in absolute z-[2] rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-widest"
                style={{
                  top: -8,
                  right: 2,
                  background: "var(--riso-butter)",
                  color: "var(--riso-ink)",
                  border: "2px solid var(--riso-ink)",
                  transform: "rotate(8deg)",
                  boxShadow: "2px 3px 0 rgba(26,22,19,0.85)",
                }}
              >
                +{surprise.points} bonus
              </span>
            )}
            {/* v2 reward: stamp slam + 16-bit confetti. No ring burst (echo). */}
            {Array.from({ length: 16 }).map((_, i) => {
              const angle = (i / 16) * Math.PI * 2;
              const dist = 120 + (i % 3) * 24;
              const shape = i % 3; // 0 dot, 1 bar, 2 squircle
              const w = shape === 2 ? 11 : shape === 1 ? 5  : 5;
              const h = shape === 2 ? 11 : shape === 1 ? 11 : 5;
              return (
                <span
                  key={i}
                  aria-hidden="true"
                  className="anim-confetti absolute left-1/2 top-1/2 block -translate-x-1/2 -translate-y-1/2"
                  style={{
                    width: w,
                    height: h,
                    background: confettiColors[i % confettiColors.length],
                    border: "1.5px solid var(--riso-ink)",
                    borderRadius: shape === 2 ? "999px" : 2,
                    ["--cx" as never]: `${Math.cos(angle) * dist}px`,
                    ["--cy" as never]: `${Math.sin(angle) * dist}px`,
                    ["--cr" as never]: `${((i * 47) % 360) - 180}deg`,
                    animationDelay: `${(0.03 + i * 0.042).toFixed(3)}s`,
                  }}
                />
              );
            })}
            <div className="relative z-[1] flex h-full w-full items-center justify-center">
              <StampMark
              name={space.name}
              zone={space.zone}
              slug={space.slug}
              hue={space.accentHue}
              progress={newCount}
              ratingsPerStamp={1}
              unlocked={true}
              size="lg"
              animate
              />
            </div>
            {/* Earned stickers, slapped wonkily onto the stamp.
                Only renders stickers whose reveal has finished. */}
            {earnedStickers.length > 0 && (() => {
              const SPOTS: React.CSSProperties[] = [
                { top: -8, right: -16 },
                { bottom: -6, left: -18 },
                { top: 120, right: -32 },
              ];
              const PEELS = [35, 215, 90];
              return earnedStickers.slice(0, revealIdx).map((s, i) => (
                <div
                  key={s.key}
                  className="absolute z-[3]"
                  style={SPOTS[i]}
                >
                  <StampSticker sticker={s} size={96} rotate={0} peelDirection={PEELS[i] ?? 0} slap />
                </div>
              ));
            })()}
          </div>

        {revealIdx < earnedStickers.length && (
          <StickerReveal
            key={earnedStickers[revealIdx].key}
            sticker={earnedStickers[revealIdx]}
            onDone={() => {
              // Small gap before the next sticker comes in.
              window.setTimeout(() => setRevealIdx((i) => i + 1), 220);
            }}
            onSkip={() => setRevealIdx(earnedStickers.length)}
          />
        )}

          {surprise?.kind === "bonus" && (
            <p className="anim-slide-up mt-6 text-[13px] font-bold italic" style={{ color: "var(--riso-ink)" }}>
              {surprise.line}
            </p>
          )}

          <div className="mt-6 flex w-full flex-col items-center pt-6">
            <button
              type="button"
              onClick={async () => {
                try { await markPassportSeen({ data: { deviceId: getDeviceId() } }); } catch { /* noop */ }
                navigate({ to: "/passport" });
              }}
              className="riso-card-lg riso-press relative min-h-[56px] w-full overflow-hidden px-6 text-[15px]"
              style={{ background: "var(--riso-bubblegum)", fontFamily: "var(--font-display)", fontWeight: 800 }}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  backgroundImage:
                    "radial-gradient(rgba(26,22,19,0.75) 1px, transparent 1.3px)",
                  backgroundSize: "7px 7px",
                  opacity: 0.22,
                  WebkitMaskImage:
                    "linear-gradient(to top, rgba(0,0,0,0.95), rgba(0,0,0,0) 90%)",
                  maskImage:
                    "linear-gradient(to top, rgba(0,0,0,0.95), rgba(0,0,0,0) 90%)",
                }}
              />
              <span className="relative">Open passport</span>
            </button>
            <Link to="/r/$spaceSlug" params={{ spaceSlug: space.slug }} reloadDocument
              className="mt-4 text-[13px] font-semibold underline underline-offset-2" style={{ color: "var(--riso-ink)" }}>
              Stamp another
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isSensory = !isPad && step <= lastSensoryStep && !kindStep;
  const dim = isSensory ? activeDims[step] : null;
  const surfaceHue = dim
    ? dim.hue
    : isPad && step === 0 && !kindStep
    ? activeDims[0].hue
    : null;
  const isColored = surfaceHue != null;

  const surfaceStyle = isColored
    ? { background: risoFor(space.slug, step), color: "var(--riso-ink)" }
    : undefined;

  const header = dim
    ? dim.question
    : kindStep && kindQuestion
    ? kindQuestion.title
    : isPad && step === 0
    ? "How does it feel right now?"
    : "Add a note?";

  const headerGlyph = dim
    ? dim.glyph
    : kindStep
    ? "📝"
    : isPad && step === 0
    ? "🎚️"
    : "✍️";

  return (
    <div
      className={`min-h-dvh ${isColored ? "" : "monk-paper text-monk-ink"}`}
      style={surfaceStyle}
    >
      {isColored && (
        <div className="riso-halftone pointer-events-none fixed inset-0" aria-hidden="true" />
      )}
      <div className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-3 pb-8">
        {/* Top bar */}
        <header className="flex items-center justify-between">
          <button
            type="button"
            onClick={goBack}
            className="min-h-[38px] rounded-full px-3 text-[13px] font-bold"
            style={{ border: "2px solid var(--riso-ink)", color: "var(--riso-ink)", background: "transparent" }}
            aria-label={step === 0 ? "Cancel rating" : "Back"}
          >
            {step === 0 ? "✕" : "←"}
          </button>
          <div className="flex items-center gap-2">
            <span className="rounded-full px-3 py-1 text-[11px] font-bold tracking-wider"
              style={{ border: "2px solid var(--riso-ink)", color: "var(--riso-ink)" }}>
              {displayStep} / {total}
            </span>
            <BugReportButton
              ariaLabel="Report a bug with this rating step"
              className="flex h-8 w-8 items-center justify-center rounded-full text-monk-ink transition-transform active:scale-95"
              style={{
                background: "color-mix(in oklab, var(--riso-tangerine) 50%, var(--color-monk-paper))",
                border: "2px solid var(--riso-ink)",
              }}
            />
          </div>
        </header>

        {/* Dot progress */}
        <div className="mt-3 flex items-center gap-1.5" aria-hidden="true">
          {Array.from({ length: total }).map((_, i) => (
            <div key={i}
              className="h-2 flex-1 rounded-full"
              style={{
                background: i < displayStep ? "var(--riso-ink)" : "rgba(26,22,19,0.28)",
              }} />
          ))}
        </div>

        {/* Body — vertically centered within remaining height */}
        <div key={`${layout}-${step}`} className="anim-panel-in flex flex-1 flex-col justify-center">
          <h1 className="text-[30px] leading-[1.05]" style={{ fontFamily: "var(--font-display)", fontWeight: 800 }}>
            {dim ? null : <span aria-hidden="true" className="mr-2 text-[26px]">{headerGlyph}</span>}
            <span>{header}</span>
          </h1>
          {kindStep && kindQuestion?.subtitle && (
            <p className="mt-2 text-[13px] font-medium" style={{ color: "var(--riso-ink)" }}>{kindQuestion.subtitle}</p>
          )}
          {step === 4 && !kindStep && <p className="mt-2 text-[13px] font-medium" style={{ color: "var(--riso-ink)" }}>Optional. 280 characters.</p>}

          <div className="mt-6">
            {dim && layout === "chips" && (
              <ChipsLayout value={vals[dim.key]} onChange={(v) => setValue(dim.key, v)}
                emoji={dim.emoji} captions={dim.captions} low={dim.low} high={dim.high} />
            )}
            {dim && layout === "slider" && (
              <SliderLayout value={vals[dim.key]} onChange={(v) => setValue(dim.key, v)}
                emoji={dim.emoji} low={dim.low} high={dim.high} />
            )}
            {dim && layout === "wheel" && (
              <WheelLayout value={vals[dim.key]} onChange={(v) => setValue(dim.key, v)}
                emoji={dim.emoji} low={dim.low} high={dim.high} />
            )}
            {dim && layout === "swipe" && (
              <SwipeLayout value={vals[dim.key]} onChange={(v) => setValue(dim.key, v)}
                emoji={dim.emoji} low={dim.low} high={dim.high} />
            )}

            {dim && (
              <div className="mt-4 flex justify-center">
                <button
                  type="button"
                  aria-label="Next"
                  disabled={vals[dim.key] == null}
                  onClick={() => {
                    pulse("advance");
                    clearAdvance();
                    if (step === lastSensoryStep && hasKind) { setKindStep(true); return; }
                    if (step === lastSensoryStep) { setStep(4); return; }
                    setStep((s) => s + 1);
                  }}
                  className="riso-card riso-press inline-flex min-h-[44px] items-center justify-center gap-1.5 px-5 text-[14px] disabled:opacity-50"
                  style={{ background: "var(--color-monk-paper)", color: "var(--riso-ink)", fontFamily: "var(--font-display)", fontWeight: 800, borderRadius: 999 }}
                >
                  <span>Next</span>
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            )}

            {isPad && step === 0 && !kindStep && (
              <PadLayout
                values={vals}
                onChange={(k, v) => setVals((p) => ({ ...p, [k]: v }))}
                onContinue={() => { if (hasKind) { setKindStep(true); } else { setStep(4); } }}
              />
            )}

            {kindStep && kindQuestion && (
              <KindChips
                chips={kindQuestion.chips}
                value={extraFlags}
                onToggle={(f) => {
                  pulse("select");
                  setExtraFlags((prev) =>
                    prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f],
                  );
                }}
                onClear={() => setExtraFlags([])}
                onNext={() => {
                  pulse("advance");
                  setKindStep(false);
                  setStep(4);
                }}
                onBack={goBack}
              />
            )}

            {step === 4 && !kindStep && (
              <div>
                <label htmlFor="note" className="sr-only">Note</label>
                <textarea
                  id="note"
                  value={note}
                  onChange={(e) => setNote(e.target.value.slice(0, 280))}
                  rows={5}
                  placeholder="What's it like in there right now?"
                  className="riso-card w-full p-4 text-[15px] focus:outline-none"
                  style={{ background: "var(--color-monk-paper)", color: "var(--riso-ink)" }}
                />
                <div className="mt-2 text-right text-[11px] font-semibold" style={{ color: "var(--riso-ink)" }}>{note.length}/280</div>
                <p className="mt-2 text-[11px] leading-snug" style={{ color: "var(--riso-ink)" }}>
                  Anonymous. No names, no accounts, just the vibe.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Footer actions (only Continue on infra, only Submit on note) */}
        <div className="mt-5 flex flex-col gap-2">
            {error && (
              <div role="alert" className="rounded-2xl bg-destructive p-3 text-[13px] text-destructive-foreground">
                {error}
              </div>
            )}
            {step === 4 && !kindStep && (
              <button
                type="button"
                disabled={submitting}
                onClick={submit}
                className="riso-card riso-press min-h-[54px] px-6 text-[15px] disabled:opacity-60"
                style={{ background: "var(--riso-tangerine)", fontFamily: "var(--font-display)", fontWeight: 800, borderRadius: 999 }}
              >
                {submitting ? "Saving…" : "Submit rating"}
              </button>
            )}
        </div>

        {/* Tweaks toolbar (demo only) — mounted-gated to avoid SSR hydration mismatch */}
        {showTweaks && mounted && (
          <div className="fixed bottom-3 right-3 z-50 rounded-2xl bg-monk-ink p-2.5 text-monk-paper shadow-lg">
            <div className="mb-1 text-[9px] font-medium uppercase tracking-widest">
              tweaks · layout
            </div>
            <div className="flex flex-wrap gap-1">
              {RATING_LAYOUTS.map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => { update({ layout: l as RatingLayout }); setStep(0); clearAdvance(); }}
                  className={`min-h-[32px] rounded-full px-2.5 text-[11px] font-medium ${
                    layout === l ? "bg-monk-paper text-monk-ink" : "bg-monk-paper/15"
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function KindChips({
  chips,
  value,
  onToggle,
  onClear,
  onNext,
  onBack,
}: {
  chips: Chip[];
  value: string[];
  onToggle: (flag: string) => void;
  onClear: () => void;
  onNext: () => void;
  onBack: () => void;
}) {
  const handleFine = () => {
    onClear();
    onNext();
  };
  const hasSelection = value.length > 0;
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-2">
        {chips.map((c) => {
          const sel = value.includes(c.flag);
          return (
            <button
              key={c.flag}
              type="button"
              role="checkbox"
              aria-checked={sel}
              onClick={() => onToggle(c.flag)}
              className="riso-card flex min-h-[64px] items-center gap-2 px-3 text-left text-[13px]"
              style={{
                background: sel ? "var(--riso-butter)" : "var(--color-monk-paper)",
                color: "var(--riso-ink)",
                border: sel ? "3px solid var(--riso-ink)" : "1.5px solid rgba(26,22,19,0.35)",
                fontFamily: "var(--font-display)",
                fontWeight: 700,
              }}
            >
              <span aria-hidden="true" className="text-[20px] leading-none">{c.glyph}</span>
              <span className="leading-tight">{c.label}</span>
            </button>
          );
        })}
        <button
          key="__fine__"
          type="button"
          onClick={handleFine}
          aria-label="All looks fine, continue"
          className="riso-card flex min-h-[64px] items-center gap-2 px-3 text-left text-[13px]"
          style={{
            background: "var(--color-monk-paper)",
            color: "var(--riso-ink)",
            border: "1.5px solid rgba(26,22,19,0.35)",
            fontFamily: "var(--font-display)",
            fontWeight: 700,
          }}
        >
          <span aria-hidden="true" className="text-[20px] leading-none">✨</span>
          <span className="leading-tight">All looks fine!</span>
        </button>
      </div>
      <div className="mt-2 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="riso-card riso-press inline-flex min-h-[44px] items-center justify-center gap-1.5 px-5 text-[14px]"
          style={{
            background: "transparent",
            color: "var(--riso-ink)",
            fontFamily: "var(--font-display)",
            fontWeight: 800,
            borderRadius: 999,
          }}
          aria-label="Back to previous question"
        >
          <span aria-hidden="true">←</span>
          <span>Back</span>
        </button>
        <button
          type="button"
          onClick={onNext}
          className="riso-card riso-press inline-flex min-h-[44px] items-center justify-center gap-1.5 px-5 text-[14px]"
          style={{
            background: "var(--color-monk-paper)",
            color: "var(--riso-ink)",
            fontFamily: "var(--font-display)",
            fontWeight: 800,
            borderRadius: 999,
          }}
        >
          <span>{hasSelection ? "Next" : "Skip"}</span>
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </div>
  );
}
