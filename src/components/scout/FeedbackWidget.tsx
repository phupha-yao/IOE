import { useEffect, useState, useSyncExternalStore } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import volumeHighIcon from "@/assets/volume-high-streamline-plump.png.asset.json";
import volumeMuteIcon from "@/assets/volume-mute-streamline-plump.png.asset.json";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { submitFeedback } from "@/lib/feedback.functions";
import { getDeviceId } from "@/lib/device-id";
import { toast } from "sonner";
import { useShake, requestShakePermission } from "@/hooks/use-shake";
import {
  haptic,
  isSoundEnabled,
  setSoundEnabled,
  subscribeToSoundPreference,
  tick,
} from "@/lib/fun";

function InfoGlyph({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true" fill="currentColor">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M24 46.5C11.5736 46.5 1.5 36.4264 1.5 24S11.5736 1.5 24 1.5 46.5 11.5736 46.5 24 36.4264 46.5 24 46.5Zm-4-34c0-2.2091 1.7909-4 4-4 2.2091 0 4 1.7909 4 4 0 2.2091-1.7909 4-4 4-2.2091 0-4-1.7909-4-4Zm6.8805 8.614c-.0705-1.1379-.7986-2.0224-1.9368-2.0885C24.6694 19.0096 24.3563 19 24 19h-3.5c-.5855 0-1.0745.0145-1.4813.037-1.1866.0659-1.9792.941-2.0089 2.1291-.0062.2473-.0098.5243-.0098.8339s.0036.5866.0098.8339c.0297 1.1881.8223 2.0632 2.0089 2.1291.4068.0225.8958.037 1.4813.037.1766 0 .3443-.0013.5037-.0038C21.0013 25.3139 21 25.6483 21 26v6.0284c-1.2699.0262-2.2173.0675-2.9122.11-1.0939.0669-1.9719.7401-2.0527 1.8331C16.0134 34.2656 16 34.6065 16 35c0 .3935.0134.7344.0351 1.0285.0808 1.093.9588 1.7662 2.0527 1.8331C19.2473 37.9325 21.1097 38 24 38c2.8903 0 4.7527-.0675 5.9122-.1384 1.0939-.0669 1.9719-.7401 2.0527-1.8331.0217-.2941.0351-.635.0351-1.0285 0-.3935-.0134-.7344-.0351-1.0285-.0808-1.093-.9588-1.7662-2.0527-1.8331-.6949-.0425-1.6423-.0838-2.9122-.11V26c0-2.3029-.0559-3.86-.1195-4.886Z"
      />
    </svg>
  );
}

export function BugGlyph({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true" fill="currentColor">
      <path d="M32.893 1.21c-.988-.494-2.19-.094-2.683.894L28.291 5.942c-1.365-.292-2.802-.443-4.292-.443-1.491 0-2.927.151-4.292.443l-1.919-3.837c-.494-.988-1.695-1.388-2.683-.894-.988.494-1.388 1.695-.894 2.683l1.663 3.326c-1.576.737-3.003 1.7-4.243 2.87-1.629 1.537-2.91 3.408-3.78 5.543 4.404 1.827 9.906 2.865 16.148 2.865 6.242 0 11.744-1.038 16.148-2.865-.871-2.135-2.152-4.006-3.78-5.543-1.24-1.17-2.667-2.134-4.243-2.87l1.663-3.326c.494-.988.094-2.19-.894-2.683Z" />
      <path d="M8.974 19.253c3.982 1.333 8.558 2.098 13.525 2.226v24.968c-4.291-.299-8.059-1.888-10.868-4.539-1.879-1.773-3.295-3.99-4.152-6.545l-3.737 1.495c-1.026.41-2.19-.089-2.6-1.114-.41-1.026.089-2.19 1.114-2.6l4.378-1.751c-.052-.52-.085-1.05-.096-1.588-.006-.264-.011-.532-.015-.805H2.499c-1.105 0-2-.896-2-2 0-1.105.895-2 2-2h4.003c.004-.849.014-1.659.029-2.433l-4.274-1.71c-1.026-.41-1.524-1.574-1.114-2.6.41-1.025 1.574-1.524 2.6-1.114l5 2c.08.032.158.069.232.11Z" />
      <path d="M25.499 21.479v24.968c4.291-.299 8.059-1.888 10.868-4.539 1.879-1.773 3.295-3.99 4.152-6.545l3.737 1.495c1.026.41 2.19-.089 2.6-1.114.41-1.026-.088-2.19-1.114-2.6l-4.378-1.751c.052-.52.085-1.05.096-1.588.006-.264.011-.532.015-.805h4.024c1.105 0 2-.896 2-2 0-1.105-.895-2-2-2h-4.003c-.004-.849-.014-1.659-.029-2.433l4.274-1.71c1.026-.41 1.524-1.574 1.114-2.6-.41-1.025-1.574-1.524-2.6-1.114l-5 2c-.08.032-.158.069-.232.11-3.982 1.333-8.557 2.098-13.524 2.226Z" />
    </svg>
  );
}

/**
 * Standalone bug / suggestion trigger with its own dialog.
 * Use this anywhere you need an inline feedback entry point
 * (e.g. inside the rating flow header).
 */
export function BugReportButton({
  className,
  style,
  ariaLabel = "Report a bug or send a suggestion",
  openSignal = 0,
}: {
  className?: string;
  style?: React.CSSProperties;
  ariaLabel?: string;
  openSignal?: number;
}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [kind, setKind] = useState<"bug" | "suggestion">("bug");
  const [message, setMessage] = useState("");
  const [contact, setContact] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const send = useServerFn(submitFeedback);

  const open = () => {
    setKind("bug");
    setMessage("");
    setContact("");
    setDone(false);
    setError(null);
    setFeedbackOpen(true);
  };

  // Open via external signal (e.g. shake-to-report).
  useEffect(() => {
    if (openSignal > 0) open();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openSignal]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim() || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await send({
        data: {
          kind,
          message: message.trim(),
          contact: contact.trim() || null,
          path: pathname,
          userAgent: typeof navigator !== "undefined" ? navigator.userAgent.slice(0, 500) : null,
          deviceId: getDeviceId(),
        },
      });
      setDone(true);
      toast.success(kind === "bug" ? "Bug report sent. Thanks!" : "Suggestion sent. Thanks!");
    } catch (err) {
      const msg = "Could not send. Please try again.";
      setError(msg);
      toast.error("Couldn't send feedback", { description: msg });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-label={ariaLabel}
        className={
          className ??
          "press-squish flex h-10 w-10 items-center justify-center rounded-full text-monk-ink shadow-sm"
        }
        style={
          style ?? {
            background: "color-mix(in oklab, var(--riso-tangerine) 50%, var(--color-monk-paper))",
            border: "1.5px solid var(--riso-ink)",
          }
        }
      >
        <BugGlyph />
      </button>

      <Dialog open={feedbackOpen} onOpenChange={setFeedbackOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-[22px] font-extrabold text-monk-ink">
              {done ? "Thanks!" : "Tell us what happened"}
            </DialogTitle>
            {!done && (
              <DialogDescription className="text-[13px] text-monk-ink/75">
                Spotted a bug, or got an idea? Both land in the same place.
              </DialogDescription>
            )}
          </DialogHeader>

          {done ? (
            <div className="space-y-3 text-[14px] leading-relaxed text-monk-ink/85">
              <p>Your note is in. We read every one.</p>
              <DialogFooter>
                <button
                  type="button"
                  onClick={() => setFeedbackOpen(false)}
                  className="riso-card riso-press min-h-[48px] w-full px-5 text-[14px]"
                  style={{
                    background: "var(--riso-lime)",
                    fontFamily: "var(--font-display)",
                    fontWeight: 800,
                    borderRadius: 999,
                  }}
                >
                  Close
                </button>
              </DialogFooter>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="space-y-4">
              <div
                role="radiogroup"
                aria-label="What kind of feedback?"
                className="grid grid-cols-2 gap-2"
              >
                {(["bug", "suggestion"] as const).map((k) => {
                  const active = kind === k;
                  return (
                    <button
                      key={k}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setKind(k)}
                      className="min-h-[44px] rounded-full px-3 text-[13px] font-semibold capitalize"
                      style={{
                        background: active
                          ? "color-mix(in oklab, var(--riso-lime) 55%, var(--color-monk-paper))"
                          : "transparent",
                        border: "1.5px solid var(--riso-ink)",
                        color: "var(--riso-ink)",
                      }}
                    >
                      {k === "bug" ? "Report a bug" : "Suggestion"}
                    </button>
                  );
                })}
              </div>

              <label className="block">
                <span className="text-[13px] font-semibold text-monk-ink">
                  {kind === "bug" ? "What went wrong?" : "What's your idea?"}
                </span>
                <textarea
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={5}
                  maxLength={4000}
                  placeholder={
                    kind === "bug"
                      ? "I tapped X and nothing happened..."
                      : "It would be great if..."
                  }
                  className="mt-1 w-full rounded-2xl border border-monk-ink/30 bg-white p-3 text-[14px] text-monk-ink outline-none focus:border-monk-ink"
                />
              </label>

              <label className="block">
                <span className="text-[13px] font-semibold text-monk-ink">Email (optional)</span>
                <input
                  type="email"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder="So we can follow up"
                  className="mt-1 w-full rounded-full border border-monk-ink/30 bg-white px-4 py-2 text-[14px] text-monk-ink outline-none focus:border-monk-ink"
                />
              </label>

              {error && (
                <p className="text-[13px] text-red-700" role="alert">
                  {error}
                </p>
              )}

              <DialogFooter className="flex-col gap-2 sm:flex-col">
                <button
                  type="submit"
                  disabled={submitting || !message.trim()}
                  className="riso-card riso-press min-h-[48px] w-full px-5 text-[14px] disabled:opacity-60"
                  style={{
                    background: "var(--riso-lime)",
                    fontFamily: "var(--font-display)",
                    fontWeight: 800,
                    borderRadius: 999,
                  }}
                >
                  {submitting ? "Sending..." : "Send"}
                </button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

export function FeedbackWidget() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const soundEnabled = useSyncExternalStore(subscribeToSoundPreference, isSoundEnabled, () => true);
  const [shakeSignal, setShakeSignal] = useState(0);
  const [shakeOptIn, setShakeOptIn] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem("ss-shake-optin") === "1";
  });

  // Lazily prompt for iOS motion permission on the first user gesture.
  useEffect(() => {
    if (shakeOptIn) return;
    if (typeof window === "undefined") return;
    const DME = (window as unknown as { DeviceMotionEvent?: { requestPermission?: unknown } })
      .DeviceMotionEvent;
    // If the API doesn't need explicit permission, auto-enable.
    if (DME && typeof (DME as { requestPermission?: unknown }).requestPermission !== "function") {
      window.localStorage.setItem("ss-shake-optin", "1");
      setShakeOptIn(true);
      return;
    }
    // iOS path: ask once on first tap.
    const onTap = async () => {
      window.removeEventListener("pointerdown", onTap);
      const ok = await requestShakePermission();
      if (ok) {
        window.localStorage.setItem("ss-shake-optin", "1");
        setShakeOptIn(true);
      }
    };
    window.addEventListener("pointerdown", onTap, { once: true });
    return () => window.removeEventListener("pointerdown", onTap);
  }, [shakeOptIn]);

  useShake(
    () => {
      haptic("bonus");
      toast.info("Shake detected, opening bug report");
      setShakeSignal((n) => n + 1);
    },
    { enabled: shakeOptIn },
  );

  const toggleSound = () => {
    const nextEnabled = !soundEnabled;
    setSoundEnabled(nextEnabled);
    haptic("tap");
    if (nextEnabled) tick("tap");
  };

  // Hide on admin/auth flows and inside the rating flow
  // (the rating shell renders its own inline bug button).
  if (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/auth") ||
    pathname.startsWith("/reset-password") ||
    pathname.startsWith("/r/")
  ) {
    return null;
  }

  return (
    <div
      className="fixed right-3 z-40 flex flex-row gap-2"
      style={{ top: "calc(env(safe-area-inset-top) + 8px)" }}
    >
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={toggleSound}
        aria-label={soundEnabled ? "Mute sounds" : "Turn sounds on"}
        aria-pressed={!soundEnabled}
        className="h-10 w-10 shrink-0 rounded-full text-monk-ink shadow-sm hover:bg-monk-paper"
        style={{
          background: "var(--color-monk-paper)",
          border: "1.5px solid var(--riso-ink)",
        }}
      >
        <img
          src={soundEnabled ? volumeHighIcon.url : volumeMuteIcon.url}
          alt=""
          aria-hidden="true"
          className="h-5 w-5 object-contain"
        />
      </Button>
      <Link
        to="/about"
        aria-label="About this study"
        className="press-squish flex h-10 w-10 items-center justify-center rounded-full text-monk-ink shadow-sm"
        style={{
          background: "var(--color-monk-paper)",
          border: "1.5px solid var(--riso-ink)",
        }}
      >
        <InfoGlyph />
      </Link>
      <BugReportButton openSignal={shakeSignal} />
    </div>
  );
}
