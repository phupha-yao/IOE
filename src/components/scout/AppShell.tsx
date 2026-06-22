import { type ReactNode } from "react";
import { TabBar } from "./TabBar";

export function AppShell({
  title,
  right,
  children,
  centered = false,
}: {
  title?: string;
  right?: ReactNode;
  children: ReactNode;
  centered?: boolean;
}) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col monk-paper">
      {/* Top bar */}
      <header className="flex h-10 shrink-0 items-center justify-between px-5 pt-2">
        <div className="min-w-0">
          {title && (
            <h1 className="font-display text-[14px] leading-tight text-monk-ink truncate">
              {title}
            </h1>
          )}
        </div>
        <div className="ml-3 shrink-0">{right}</div>
      </header>

      {/* Scroll area */}
      <div className={`flex flex-1 flex-col px-5 pt-6 pb-[104px] ${centered ? "justify-center" : ""}`}>
        {children}
      </div>

      <TabBar />
    </div>
  );
}