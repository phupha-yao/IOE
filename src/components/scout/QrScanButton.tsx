import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import jsQR from "jsqr";
import { X } from "lucide-react";
import scanIcon from "@/assets/scan-sticker.png.asset.json";
import { haptic, swoop } from "@/lib/fun";
import { Button } from "@/components/ui/button";

type Status = "idle" | "opening" | "scanning" | "error";

function extractSpaceSlug(qrText: string): string | null {
  try {
    const url = new URL(qrText, window.location.origin);
    const allowedHosts = new Set([window.location.host, "scoutioe.lovable.app"]);
    if (!allowedHosts.has(url.host)) return null;
    const m = url.pathname.match(/^\/r\/([a-z0-9-]+)$/i);
    if (m) return m[1];
    const m2 = url.pathname.match(/^\/z\/([a-z0-9-]+)$/i);
    if (m2) return m2[1];
    return null;
  } catch {
    return null;
  }
}

export function QrScanButton({ footer }: { footer?: ReactNode } = {}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const frameRef = useRef<number | null>(null);
  const lastScanRef = useRef(0);
  const navigate = useNavigate();
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);

  const stopCamera = useCallback(() => {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    frameRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  const closeScanner = useCallback(() => {
    stopCamera();
    setStatus("idle");
    setError(null);
  }, [stopCamera]);

  useEffect(() => stopCamera, [stopCamera]);

  const scanFrame = useCallback(() => {
    const video = videoRef.current;
    if (!video || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
      frameRef.current = requestAnimationFrame(scanFrame);
      return;
    }

    const now = performance.now();
    if (now - lastScanRef.current >= 160) {
      lastScanRef.current = now;
      const canvas = document.createElement("canvas");
      const maxWidth = 720;
      const scale = Math.min(1, maxWidth / video.videoWidth);
      canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
      canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (context) {
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        const image = context.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(image.data, image.width, image.height, {
          inversionAttempts: "attemptBoth",
        });
        if (code?.data) {
          const slug = extractSpaceSlug(code.data);
          if (slug) {
            stopCamera();
            swoop();
            haptic("advance");
            navigate({ to: "/r/$spaceSlug", params: { spaceSlug: slug } });
            return;
          }
          setError("That QR isn't a Sensory Scout sticker.");
        }
      }
    }
    frameRef.current = requestAnimationFrame(scanFrame);
  }, [navigate, stopCamera]);

  const openScanner = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus("error");
      setError("This browser can't open the camera. Try another browser or device.");
      return;
    }
    setStatus("opening");
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: "environment" } },
      });
      streamRef.current = stream;
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      const video = videoRef.current;
      if (!video) {
        stopCamera();
        return;
      }
      video.srcObject = stream;
      await video.play();
      setStatus("scanning");
      frameRef.current = requestAnimationFrame(scanFrame);
    } catch (err) {
      setStatus("error");
      setError(
        err instanceof DOMException && err.name === "NotAllowedError"
          ? "Camera access is blocked. Allow camera access in your browser settings and try again."
          : "The camera couldn't open. Check that another app isn't using it, then try again.",
      );
    }
  };

  return (
    <div className="flex flex-col items-stretch gap-3">
      <Button
        type="button"
        onClick={openScanner}
        disabled={status === "opening"}
        className="riso-card-lg riso-press min-h-[56px] w-full gap-2.5 px-5 text-[15.5px]"
        style={{
          background: "color-mix(in oklab, var(--riso-lime) 45%, var(--color-monk-paper))",
          fontFamily: "var(--font-display)",
          fontWeight: 800,
          color: "var(--riso-ink)",
        }}
      >
        <img
          src={scanIcon.url}
          alt=""
          aria-hidden="true"
          style={{ width: 22, height: 22, objectFit: "contain" }}
        />
        {status === "opening" ? "Opening camera…" : "Scan a sticker"}
      </Button>
      {status === "error" && error && (
        <p role="alert" className="text-[12.5px] leading-snug text-monk-ink/80">
          {error}
        </p>
      )}
      {footer}

      {status !== "idle" && status !== "error" && (
        <div
          className="fixed inset-0 z-[100] flex flex-col overflow-hidden bg-monk-ink"
          role="dialog"
          aria-modal="true"
          aria-label="Scan a Sensory Scout sticker"
        >
          <video
            ref={videoRef}
            muted
            playsInline
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-monk-ink/20" aria-hidden="true" />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={closeScanner}
            aria-label="Close scanner"
            className="absolute right-5 top-[max(1.25rem,env(safe-area-inset-top))] z-10 h-12 w-12 rounded-full border-2 border-monk-paper bg-monk-ink/70 text-monk-paper hover:bg-monk-ink"
          >
            <X className="size-6" aria-hidden="true" />
          </Button>

          <div className="relative z-[1] flex min-h-dvh flex-col items-center justify-center px-8 pb-20 pt-24">
            <div
              className="relative aspect-square w-full max-w-[280px] text-cicely-yellow"
              aria-hidden="true"
            >
              <span className="absolute left-0 top-0 h-16 w-16 rounded-tl-3xl border-l-[5px] border-t-[5px] border-current" />
              <span className="absolute right-0 top-0 h-16 w-16 rounded-tr-3xl border-r-[5px] border-t-[5px] border-current" />
              <span className="absolute bottom-0 left-0 h-16 w-16 rounded-bl-3xl border-b-[5px] border-l-[5px] border-current" />
              <span className="absolute bottom-0 right-0 h-16 w-16 rounded-br-3xl border-b-[5px] border-r-[5px] border-current" />
            </div>
            <div className="mt-8 rounded-2xl bg-monk-ink/80 px-5 py-3 text-center text-monk-paper">
              <p className="font-display text-[18px] font-extrabold">
                Point at the QR code on the sticker
              </p>
              {error && (
                <p role="status" className="mt-1 text-[13px] text-monk-paper/85">
                  {error}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
