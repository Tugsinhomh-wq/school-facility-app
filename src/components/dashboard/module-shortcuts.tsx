import { ChevronRight } from "lucide-react";
import Link from "next/link";

import { NAV_ICONS } from "@/components/layout/module-icons";
import type { HomeShortcut } from "@/lib/home-data";
import { cn } from "@/lib/utils";

/** Role-scoped module directory rendered as either a full-width grid or a right-hand rail. */
export function ModuleShortcuts({
  shortcuts,
  layout = "grid",
}: {
  shortcuts: HomeShortcut[];
  layout?: "grid" | "rail";
}) {
  if (shortcuts.length === 0) return null;

  const gridCols =
    layout === "rail"
      ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-1"
      : shortcuts.length <= 2
        ? "grid-cols-1 sm:grid-cols-2"
        : shortcuts.length === 4 || shortcuts.length >= 7
          ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
          : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";

  return (
    <section aria-labelledby="shortcuts-h">
      <h2
        id="shortcuts-h"
        className="font-display text-lg font-semibold tracking-tight text-foreground"
      >
        บริการและงานในระบบ
      </h2>
      <ul className={cn("mt-3 grid gap-2.5", gridCols)}>
        {shortcuts.map((item) => {
          const Icon = NAV_ICONS[item.id] ?? NAV_ICONS.home;
          return (
            <li key={item.id}>
              <Link
                href={item.href}
                className="flex min-h-14 items-center gap-3.5 rounded-xl border border-border bg-card px-4 py-3 outline-none transition-colors hover:border-primary/35 hover:bg-muted/40 focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/8 text-primary">
                  <Icon className="size-[18px]" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold leading-snug text-foreground">
                    {item.label}
                  </span>
                  <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                    {item.description}
                  </span>
                </span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
