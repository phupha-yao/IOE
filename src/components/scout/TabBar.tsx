import { Link, useRouterState } from "@tanstack/react-router";
import scanIcon from "@/assets/nav-scan.png.asset.json";
import passportIcon from "@/assets/nav-passport.png.asset.json";
import zonesIcon from "@/assets/nav-zones.png.asset.json";
import { pulse } from "@/lib/fun";

type Tab = {
  to: "/scan" | "/passport" | "/zones";
  label: string;
  icon: string;
  tint: string;
  matches: (pathname: string) => boolean;
};

const TABS: Tab[] = [
  {
    to: "/scan",
    label: "Scan",
    icon: scanIcon.url,
    tint: "color-mix(in oklab, var(--riso-tangerine) 45%, var(--color-monk-paper))",
    matches: (p) => p === "/" || p === "/scan" || p.startsWith("/welcome"),
  },
  {
    to: "/passport",
    label: "Passport",
    icon: passportIcon.url,
    tint: "color-mix(in oklab, var(--riso-lime) 45%, var(--color-monk-paper))",
    matches: (p) => p.startsWith("/passport"),
  },
  {
    to: "/zones",
    label: "Floors",
    icon: zonesIcon.url,
    tint: "color-mix(in oklab, var(--riso-sky) 55%, var(--color-monk-paper))",
    matches: (p) => p.startsWith("/zones") || p.startsWith("/z/") || p.startsWith("/r/"),
  },
];

export function TabBar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return (
    <nav
      aria-label="Primary"
      className="fixed bottom-3 left-1/2 z-40 -translate-x-1/2"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul
        className="grid items-center gap-1 p-1.5"
        style={{
          width: "calc(100vw - 20px)",
          maxWidth: 412,
          gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
          background: "var(--color-monk-paper)",
          border: "2px solid var(--riso-ink)",
          borderRadius: 999,
          boxShadow: "1px 1px 0 0 var(--riso-ink)",
        }}
      >
        {TABS.map((t) => {
          const active = t.matches(pathname);
          const restBg = "transparent";
          return (
            <li key={t.to} className="min-w-0">
              <Link
                to={t.to}
                aria-current={active ? "page" : undefined}
                onClick={() => {
                  if (!active) pulse("tap");
                }}
                className="press-squish flex min-h-12 w-full items-center justify-center gap-2 px-1.5 text-xs leading-none font-bold uppercase tracking-[0.02em] transition-transform focus-visible:outline-[2px] focus-visible:outline-solid focus-visible:[outline-color:var(--riso-ink)] focus-visible:[outline-offset:2px]"
                style={{
                  background: active ? t.tint : restBg,
                  color: "var(--riso-ink)",
                  border: active ? "1.5px solid var(--riso-ink)" : "1.5px solid transparent",
                  borderRadius: 999,
                  boxShadow: "none",
                  width: "100%",
                }}
              >
                <span className="flex h-5 w-5 shrink-0 items-center justify-center">
                  <img
                    aria-hidden="true"
                    src={t.icon}
                    alt=""
                    className="h-[18px] w-[18px] object-contain"
                  />
                </span>
                <span>{t.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
