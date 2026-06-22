import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function PrivacyDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-[22px] font-extrabold text-monk-ink">
            Privacy, in plain English
          </DialogTitle>
          <DialogDescription className="text-[13px] font-semibold uppercase tracking-wider text-monk-ink/75">
            Proof of concept · IOE Library
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 text-[14px] leading-relaxed text-monk-ink/85">
          <p>
            Short version: <strong>no accounts, no tracking,</strong> and your ratings are
            only used for this study. We're not building a profile of you.
          </p>
          <p>
            No accounts, no emails, no tracking pixels. A random device id is
            stored on your phone so your stamps stick around — it never leaves
            this device in a form anyone can trace back to you.
          </p>
          <p>
            Ratings are anonymous and aggregated. We keep them so the next
            student can find a spot that suits them.
          </p>
          <p className="text-monk-ink/75">
            Questions? <a href="mailto:hello@withcicely.com" className="underline underline-offset-2">hello@withcicely.com</a>
          </p>
        </div>
        <DialogFooter>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="riso-card riso-press min-h-[48px] w-full px-5 text-[14px]"
            style={{ background: "var(--riso-lime)", fontFamily: "var(--font-display)", fontWeight: 800, borderRadius: 999 }}
          >
            OK, got it
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}