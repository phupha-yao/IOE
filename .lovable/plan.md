## Goal

After a rating is submitted and the stamp slams, if any stickers were earned, play a brief reveal: scene dims, the sticker rises with a name + one-line why, then slaps into its corner on the stamp. Queue multiple stickers. Skip entirely when no stickers earned. Accessible, calm, dismissible.

## Sequence (per sticker)

1. T+0: stamp slam (existing). No change.
2. T+700ms: backdrop fades to a soft dim + blur over the rest of the frame. Stamp stays crisp underneath.
3. T+800ms: sticker scales in at center, slight wobble rotation (about 8 degrees back and forth, settles). Caption fades in below: bold name, one-line why under it.
4. T+1700ms: caption fades out, sticker shrinks + translates to its target corner on the stamp, slap animation plays on arrival (existing `slap` prop).
5. T+2400ms: backdrop clears. If another sticker is queued, repeat from step 2 with a 200ms gap.

Total per sticker: ~1.7s on-screen, ~2.5s including transition. Capped at 3 stickers (already enforced).

## Accessibility

- Wrap reveal in a `role="status"` `aria-live="polite"` region announcing "Sticker earned: {name}. {why}". One announcement per sticker.
- Skip button (visible, top-right of dim layer): "Skip" with `aria-label="Skip sticker reveal"`. Tapping or pressing Esc cancels the queue and snaps remaining stickers to their corners.
- Respect `prefers-reduced-motion`: no wobble, no scale-in, no slap keyframe. Sticker fades in at center for 600ms with caption, fades out, appears at its corner. Backdrop still dims so the announcement and caption are readable.
- Caption uses existing ink-on-paper tokens (AA on the dim layer). Min 14px body, 16px name. Tap targets on the Skip button >= 44x44.
- Backdrop is `rgba(26,22,19,0.55)` + `backdrop-filter: blur(4px)`, applied only to the reveal area, not the stamp. Stamp pierces through via z-index so it stays the visual anchor.

## Changes

### 1. `src/components/scout/RatingShell.tsx` (step 5 confirmation)

- Replace current "render all earned stickers at once with anim-bubble-in" block with a queued `<StickerReveal>` overlay component.
- Manage queue with a single `revealIndex` state. When `earnedStickers` arrives, start at 0. After each reveal completes (onDone), advance. When index >= length, render the stickers statically pinned to their corners on the stamp (using existing `<StampSticker slap={false}>` positions).
- Final resting positions reuse the existing `SPOTS` and `PEELS` arrays.

### 2. `src/components/scout/StickerReveal.tsx` (new)

- Props: `sticker`, `targetRect` (corner position relative to stamp center), `onDone`, `reducedMotion`.
- Renders fixed overlay: dim + blur backdrop, centered sticker, caption block (name + why), Skip button.
- Drives the sequence with timeouts; cancellable on unmount or Skip.
- Uses `<StampSticker slap>` for the final slap once the sticker reaches the target corner. Movement to target uses a CSS transform with `transition: transform 600ms cubic-bezier(.4,.1,.3,1), scale 600ms`.

### 3. `src/components/scout/StampSticker.tsx` / `StickerPeel.css`

- No structural change. Reuse `slap` prop. Add a `sr-only` accessible name path via the existing `aria-label` on `StampSticker`.

### 4. No copy changes elsewhere

- The "why" text comes from `STICKER_CATALOG[key].why` already defined in `src/lib/stickers.ts`. For philatelist/master, use the existing `philatelistWhy(tier)` / `masterWhy(setName)` strings (already attached in `computeStickers`).

## Out of scope

- No changes to passport page, no permanent caption clutter.
- No new sticker types, no server changes.
- No drag, popover, or info dialog on the passport.

## Technical notes

- Reveal overlay is local to the confirmation screen (`step === 5`), so it cannot appear on the passport or anywhere else.
- `prefers-reduced-motion` detected via `window.matchMedia("(prefers-reduced-motion: reduce)")` inside `StickerReveal`.
- Skip handler clears all timeouts, calls `onDone` for the rest of the queue synchronously so the static stickers render immediately.
- Backdrop uses `position: fixed; inset: 0` constrained to the confirmation screen container via portal-free render (the confirmation screen already fills the viewport).
