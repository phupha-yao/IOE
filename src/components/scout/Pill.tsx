import { type ReactNode } from "react";
import { toneSurface, toneSoft, toneDeep } from "@/lib/dimensions";

type Props = {
  children: ReactNode;
  hue?: number;
  selected?: boolean;
  onClick?: () => void;
  as?: "button" | "span";
  size?: "sm" | "md";
  ariaPressed?: boolean;
};

export function Pill({
  children, hue, selected = true, onClick, as = "button", size = "md", ariaPressed,
}: Props) {
  const Tag: any = as;
  const padX = size === "sm" ? "px-3" : "px-4";
  const height = size === "sm" ? "min-h-[30px]" : "min-h-[38px]";
  const fontSize = size === "sm" ? "text-[12px]" : "text-[13px]";

  const colored = hue != null;
  const bg = colored
    ? (selected ? toneSurface(hue) : toneSoft(hue))
    : (selected ? "var(--color-monk-ink)" : "var(--color-monk-paper-deep)");
  const fg = colored
    ? (selected ? "var(--color-monk-paper)" : toneDeep(hue))
    : (selected ? "var(--color-monk-paper)" : "var(--color-monk-ink)");
  const border = colored
    ? (selected ? "rgba(0,0,0,0.18)" : "rgba(0,0,0,0.08)")
    : "rgba(0,0,0,0.10)";

  return (
    <Tag
      onClick={onClick}
      aria-pressed={ariaPressed}
      className={`press-squish inline-flex items-center justify-center gap-1.5 rounded-full ${padX} ${height} ${fontSize} font-display font-semibold leading-none whitespace-nowrap`}
      style={{ background: bg, color: fg, border: `1.5px solid ${border}` }}
    >
      {children}
    </Tag>
  );
}