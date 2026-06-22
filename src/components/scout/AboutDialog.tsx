import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function AboutDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-[22px] font-extrabold text-monk-ink">
            What is this?
          </DialogTitle>
          <DialogDescription className="text-[13px] font-semibold uppercase tracking-wider text-monk-ink/75">
            By Cicely Access Ltd
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 text-[14px] leading-relaxed text-monk-ink/85">
          <p>
            Sensory Scout is a tiny proof of concept by <strong>Cicely</strong> — a startup
            building participation and spatial data infrastructure for the built environment.
          </p>
          <p>
            We help institutions like councils, universities, housing providers, and
            developers collect better evidence from the communities affected by planning
            and accessibility decisions — particularly groups that are often
            underrepresented in traditional consultation.
          </p>
          <p>
            Accessible built environments matter:{" "}
            <strong>1 in 3 disabled people can't find a room that actually works for them.</strong>{" "}
            This little experiment is one way of changing that — by collecting honest,
            subjective reviews from the people in the room.
          </p>
          <p className="text-monk-ink/75">
            Want to know more or join our focus group?{" "}
            <a href="mailto:hello@withcicely.com" className="underline underline-offset-2 font-semibold text-monk-ink">
              hello@withcicely.com
            </a>
          </p>
        </div>
        <DialogFooter>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="riso-card riso-press min-h-[48px] w-full px-5 text-[14px]"
            style={{ background: "var(--riso-lime)", fontFamily: "var(--font-display)", fontWeight: 800, borderRadius: 999 }}
          >
            Got it
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}