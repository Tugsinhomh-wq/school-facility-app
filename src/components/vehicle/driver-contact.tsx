import { Phone, UserRound } from "lucide-react";

import { formatThaiPhone, telHref } from "@/lib/vehicle";
import { cn } from "@/lib/utils";

const focusRing = "outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

export type DriverInfo = { name: string; phone: string | null };

/**
 * Displays a vehicle's regular driver and a direct `tel:` link across the week grid,
 * mobile cards, booking form, confirmation, and trip detail views.
 */
export function DriverContact({
  driver,
  variant,
  hint,
  className,
}: {
  driver: DriverInfo | null;
  variant: "cell" | "bar" | "inline";
  hint?: string;
  className?: string;
}) {
  if (!driver) return null;
  const href = telHref(driver.phone);
  const display = formatThaiPhone(driver.phone);

  if (variant === "cell") {
    return (
      <div className={cn("space-y-0.5 pt-0.5", className)}>
        {driver.name && (
          <p className="flex items-center gap-1.5 text-xs font-medium text-foreground/90">
            <UserRound className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
            <span className="truncate">{driver.name}</span>
          </p>
        )}
        {href && display && (
          <a
            href={href}
            aria-label={`โทรหา ${driver.name || "คนขับประจำ"} ${display}`}
            className={cn(
              "-mx-1 -my-1.5 inline-flex min-h-9 items-center gap-1.5 rounded px-1 py-1 text-xs font-medium tabular-nums text-primary transition-colors hover:underline",
              focusRing,
            )}
          >
            <Phone className="size-3.5 shrink-0" aria-hidden />
            <span>{display}</span>
          </a>
        )}
      </div>
    );
  }

  if (variant === "inline") {
    return (
      <span className={cn("inline-flex flex-wrap items-center gap-x-2.5 gap-y-1", className)}>
        {driver.name && <span>{driver.name}</span>}
        {href && display && (
          <a
            href={href}
            aria-label={`โทรหา ${driver.name || "คนขับประจำ"} ${display}`}
            className={cn(
              "-my-2 inline-flex min-h-11 items-center gap-1.5 rounded-md px-1.5 font-medium tabular-nums text-primary transition-colors hover:underline",
              focusRing,
            )}
          >
            <Phone className="size-4 shrink-0" aria-hidden />
            <span>{display}</span>
          </a>
        )}
      </span>
    );
  }

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-2.5 rounded-lg bg-muted/55 px-3 py-2.5",
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-card text-muted-foreground">
          <UserRound className="size-4" aria-hidden />
        </span>
        <div className="min-w-0">
          {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
          <p className="truncate text-sm font-medium text-foreground">
            {driver.name || "คนขับประจำ"}
          </p>
        </div>
      </div>

      {href && display && (
        <a
          href={href}
          aria-label={`โทรหา ${driver.name || "คนขับประจำ"} ${display}`}
          className={cn(
            "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg border border-primary/25 bg-card px-3 text-sm font-semibold tabular-nums text-primary transition-colors hover:bg-primary/8",
            focusRing,
          )}
        >
          <Phone className="size-4 shrink-0" aria-hidden />
          <span>{display}</span>
        </a>
      )}
    </div>
  );
}
