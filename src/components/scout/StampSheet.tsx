import { useEffect, useId, useState } from "react";
import { Link } from "@tanstack/react-router";
import { X, Search } from "lucide-react";
import { getMyRatingsForSpace, type MyRatingRow } from "@/lib/ratings.functions";
import { getDeviceId } from "@/lib/device-id";
import { computeStickers, type StickerFlags } from "@/lib/stickers";
import { StampSticker } from "./StampSticker";
import { ChatBubbleLockIcon } from "./ChatBubbleLockIcon";

type Props = {
  open: boolean;
  onClose: () => void;
  spaceSlug: string;
  spaceName: string;
  spaceZone: string;
  unlocked: boolean;
  stickerFlags?: StickerFlags;
  onInspect?: () => void;
};

const DIM_LABEL: Record<string, string> = {
  noise: "Noise",
  light: "Light",
  crowd: "Crowd",
  temp: "Temp",
};

// Pastel per-dimension swatches, mixed from existing tone tokens into paper
// so they read as soft postcard chips with AAA-friendly ink text.
const DIM_PILL: Record<string, { bg: string; border: string }> = {
  noise: { bg: "var(--riso-tangerine)", border: "var(--riso-ink)" },
  light: { bg: "var(--riso-butter)",    border: "var(--riso-ink)" },
  crowd: { bg: "var(--riso-lime)",      border: "var(--riso-ink)" },
  temp:  { bg: "var(--riso-sky)",       border: "var(--riso-ink)" },
};

function fmtWhen(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function RatingRow({ row }: { row: MyRatingRow }) {
  const dims: [keyof MyRatingRow, number | null][] = [
    ["noise", row.noise],
    ["light", row.light],
    ["crowd", row.crowd],
    ["temp", row.temp],
  ];
  return (
    <li className="rounded-lg border border-monk-ink/15 bg-monk-paper/60 p-3">
      <div className="text-[11px] font-bold uppercase tracking-widest text-monk-ink">
        {fmtWhen(row.createdAt)}
      </div>
      <ul className="mt-2 grid grid-cols-4 gap-1.5">
        {dims.map(([k, v]) =>
          v == null ? null : (
            <li
              key={k}
              className="flex flex-col items-center justify-center rounded-md px-1 py-1.5 text-[11px] font-bold text-monk-ink leading-tight"
              style={{
                background: DIM_PILL[k as string]?.bg,
                border: `1.5px solid ${DIM_PILL[k as string]?.border ?? "rgba(26,22,19,0.25)"}`,
                boxShadow: "2px 2px 0 0 var(--riso-ink)",
                backgroundImage:
                  "radial-gradient(rgba(26,22,19,0.06) 0.5px, transparent 0.6px)",
                backgroundSize: "5px 5px",
              }}
            >
              <span className="text-[9px] uppercase tracking-wider">{DIM_LABEL[k]}</span>
              <span className="text-[13px] font-extrabold">{v}/5</span>
            </li>
          ),
        )}
      </ul>
      {row.note && (
        <p className="mt-2 text-[13px] leading-snug text-monk-ink/85">
          &ldquo;{row.note}&rdquo;
        </p>
      )}
    </li>
  );
}

export function StampSheet({
  open,
  onClose,
  spaceSlug,
  spaceName,
  spaceZone,
  unlocked,
  stickerFlags,
  onInspect,
}: Props) {
  const titleId = useId();
  const [rows, setRows] = useState<MyRatingRow[] | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!open || !unlocked) return;
    setRows(null);
    setLoadErr(null);
    setShowAll(false);
    getMyRatingsForSpace({ data: { spaceSlug, deviceId: getDeviceId() } })
      .then((d) => setRows(d.ratings))
      .catch((e: unknown) =>
        setLoadErr(e instanceof Error ? e.message : "Couldn't load your ratings."),
      );
  }, [open, unlocked, spaceSlug, reloadKey]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const visible = rows ? (showAll ? rows : rows.slice(0, 1)) : [];
  const earned = stickerFlags ? computeStickers(stickerFlags) : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <button
        type="button"
        aria-label="Close"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 bg-monk-ink/40"
      />
      <div
        className="anim-slide-up relative mx-auto w-full max-w-md rounded-t-3xl px-6 pt-10"
        style={{
          borderTop: "2.5px solid var(--riso-ink)",
          borderLeft: "2.5px solid var(--riso-ink)",
          borderRight: "2.5px solid var(--riso-ink)",
          paddingBottom: "calc(2.5rem + env(safe-area-inset-bottom))",
          background: "var(--color-monk-paper, #fbf8f1)",
          overflow: "hidden",
        }}
      >
        {/* Single-color halftone ombre, intense at bottom-left, fading up */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "radial-gradient(color-mix(in oklab, var(--riso-lime, #c7d96a) 90%, var(--riso-ink)) 1.3px, transparent 1.6px)",
            backgroundSize: "8px 8px",
            opacity: 0.15,
            WebkitMaskImage:
              "linear-gradient(to top, rgba(0,0,0,0.95), rgba(0,0,0,0) 75%)",
            maskImage:
              "linear-gradient(to top, rgba(0,0,0,0.95), rgba(0,0,0,0) 75%)",
          }}
        />
        <div className="relative">
        <div
          className="mx-auto mb-8 h-1.5 w-10 rounded-full bg-monk-ink/30"
          aria-hidden="true"
        />
        <div className="mt-4 min-w-0">
          <div className="font-display text-[15px] font-extrabold uppercase tracking-[0.14em] text-monk-ink">
            {spaceZone}
          </div>
          <h2 id={titleId} className="mt-1 font-display text-[22px] font-extrabold leading-tight text-monk-ink">
            {spaceName}
          </h2>
        </div>

        <div className="mt-8">
          {unlocked && earned.length > 0 && (
            <div className="mb-6">
              <div className="text-[11px] font-bold uppercase tracking-widest text-monk-ink/75">
                Stickers earned
              </div>
              <ul className="mt-3 flex flex-col gap-3">
                {earned.map((s) => (
                  <li key={s.key} className="flex items-center gap-3">
                    <StampSticker sticker={s} size={56} rotate={-6} peelDirection={45} />
                    <div
                      style={{
                        fontFamily: "var(--font-display, ui-sans-serif)",
                        color: "var(--riso-ink)",
                      }}
                    >
                      <div style={{ fontSize: 14, fontWeight: 800 }}>{s.name}</div>
                      <div style={{ fontSize: 12, fontWeight: 500, opacity: 0.85 }}>
                        {s.why}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {!unlocked ? (
            <div className="flex flex-col items-center gap-4 py-4 text-center">
              <ChatBubbleLockIcon size={96} />
              <p className="font-display text-[20px] font-extrabold leading-tight text-monk-ink">
                Not collected yet.
              </p>
            </div>
          ) : loadErr ? (
            <div role="alert" className="flex flex-col items-start gap-2">
              <p className="text-[13px] text-monk-ink/80">
                Couldn't load your reviews. {loadErr}
              </p>
              <button
                type="button"
                onClick={() => setReloadKey((k) => k + 1)}
                className="rounded-full border border-monk-ink/30 px-3 py-1 text-[12px] font-bold uppercase tracking-wider text-monk-ink transition-transform active:scale-95"
              >
                Try again
              </button>
            </div>
          ) : rows == null ? (
            <div className="flex items-center gap-2 text-[13px] text-monk-ink/75">
              <span
                aria-hidden="true"
                className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-monk-ink/30 border-t-monk-ink"
              />
              <span>Fetching your reviews...</span>
            </div>
          ) : rows.length === 0 ? (
            <p className="text-[13px] text-monk-ink/80">
              No notes recorded on this device yet.
            </p>
          ) : (
            <div
              className="mt-6 rounded-xl p-3"
              style={{
                background: "var(--color-monk-paper)",
                border: "2px solid var(--riso-ink)",
                boxShadow: "2px 2px 0 0 var(--riso-ink)",
              }}
            >
              <div className="text-[11px] font-bold uppercase tracking-widest text-monk-ink">
                Your reviews
              </div>
              <ul className="mt-3 flex flex-col gap-2">
                {visible.map((r, i) => (
                  <RatingRow key={`${r.createdAt}-${i}`} row={r} />
                ))}
              </ul>
              {rows.length > 1 && !showAll && (
                <button
                  type="button"
                  onClick={() => setShowAll(true)}
                  className="mt-3 inline-flex items-center gap-1 text-[12px] font-semibold text-monk-ink underline underline-offset-2"
                >
                  See all {rows.length} ratings <span aria-hidden="true">→</span>
                </button>
              )}
            </div>
          )}
        </div>

        <div className="mt-10 flex flex-col gap-3">
          {unlocked && onInspect && (
            <button
              type="button"
              onClick={onInspect}
              className="flex min-h-[44px] items-center justify-center gap-2 rounded-lg border-2 border-monk-ink bg-monk-paper px-4 text-[13px] font-extrabold uppercase tracking-wider text-monk-ink transition-transform active:scale-95"
              style={{ boxShadow: "2px 2px 0 0 var(--riso-ink)" }}
            >
              <Search size={14} strokeWidth={2.5} aria-hidden="true" />
              Inspect stamp
            </button>
          )}
          <Link
            to="/r/$spaceSlug"
            params={{ spaceSlug }}
            onClick={onClose}
            className="riso-card riso-press flex min-h-[48px] items-center justify-center gap-2 px-4 text-[14px]"
            style={{
              background: "var(--riso-lime)",
              fontFamily: "var(--font-display)",
              fontWeight: 800,
              color: "var(--riso-ink)",
            }}
          >
            {unlocked ? "Rate this space again" : "Rate this space"}{" "}
            <span aria-hidden="true">→</span>
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[40px] items-center justify-center gap-1.5 text-[13px] font-semibold text-monk-ink/75"
          >
            <X size={14} strokeWidth={2.5} aria-hidden="true" />
            Close
          </button>
        </div>
        </div>
      </div>
    </div>
  );
}