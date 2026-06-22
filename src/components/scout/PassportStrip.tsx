import { Link } from "@tanstack/react-router";
import { StampMark } from "./StampMark";

type Mini = {
  slug: string;
  hue: number;
  unlocked: boolean;
  progress: number;
  name?: string;
  zone?: string;
};

const PLACEHOLDERS: { name: string; zone: string; hue: number }[] = [
  { name: "Main Library", zone: "WC1E 6BT", hue: 30 },
  { name: "Institute of Ed", zone: "WC1H 0AL", hue: 145 },
  { name: "Student Centre", zone: "WC1H 0AY", hue: 250 },
  { name: "Portico", zone: "WC1E 6BT", hue: 325 },
  { name: "Cruciform Hub", zone: "WC1E 6DE", hue: 80 },
  { name: "Bartlett", zone: "WC1H 0NN", hue: 285 },
];

export function PassportStrip({ stamps }: { stamps: Mini[]; total?: number; ratingsPerStamp?: number }) {
  const list = stamps.length
    ? stamps.map((s, i) => ({
        slug: s.slug,
        name: s.name ?? PLACEHOLDERS[i % 6].name,
          zone: s.zone ?? PLACEHOLDERS[i % 6].zone,
        hue: s.hue,
        collected: s.unlocked,
      }))
    : PLACEHOLDERS.map((p, i) => ({
        slug: `placeholder-${i}`,
        name: p.name,
        zone: p.zone,
        hue: p.hue,
        collected: false,
      }));

  return (
    <ul className="-mx-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-6 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {list.map((s, i) => {
        const item = (
          <>
            <StampMark
              name={s.name}
              zone={s.zone}
              slug={s.slug}
              hue={s.hue}
              progress={s.collected ? 1 : 0}
              ratingsPerStamp={1}
              unlocked={s.collected}
              size="md"
              rotate={0}
              index={i + 1}
            />
            <p className="mt-2 line-clamp-1 text-center text-[11px] font-semibold text-monk-ink/75">
              {s.name}
            </p>
          </>
        );
        return (
          <li
            key={s.slug}
            className="flex shrink-0 snap-start flex-col items-center"
            style={{ width: 120 }}
          >
            {s.slug.startsWith("placeholder-") ? (
              <div>{item}</div>
            ) : (
              <Link
                to="/z/$spaceSlug"
                params={{ spaceSlug: s.slug }}
                aria-label={`${s.zone}: ${s.name} — view zone`}
                className="block rounded-2xl focus-visible:outline-[2px] focus-visible:outline-solid focus-visible:[outline-color:var(--riso-ink)] focus-visible:[outline-offset:3px]"
              >
                {item}
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}