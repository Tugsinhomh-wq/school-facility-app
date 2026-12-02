import { AlertTriangle, ChevronRight } from "lucide-react";
import Link from "next/link";

import type { HomeAlert } from "@/lib/home-data";
import { cn } from "@/lib/utils";

/** High-priority operational alerts (open emergencies, overdue internal control measures). */
export function UrgentBanner({ alerts }: { alerts: HomeAlert[] }) {
  if (alerts.length === 0) return null;

  return (
    <section aria-label="รายการด่วนที่ต้องตรวจสอบ" className="grid gap-3 md:grid-cols-2">
      {alerts.map((alert) => (
        <Link
          key={alert.key}
          href={alert.href}
          className={cn(
            "group flex min-h-16 items-center gap-3.5 rounded-xl border border-queue-emergency-bar/35 bg-queue-emergency px-4 py-3.5 outline-none transition-colors",
            "hover:border-queue-emergency-bar/55 focus-visible:ring-3 focus-visible:ring-ring/50",
            alerts.length === 1 && "md:col-span-2",
          )}
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-queue-emergency-bar text-white">
            <AlertTriangle className="size-5" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold leading-snug text-foreground">
              {alert.title}
            </span>
            <span className="mt-0.5 block text-sm text-foreground/75 break-words">
              {alert.detail}
            </span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-background/85 px-3 py-1.5 text-sm font-medium text-queue-emergency-bar transition-colors group-hover:bg-background">
            {alert.cta}
            <ChevronRight className="size-4" aria-hidden />
          </span>
        </Link>
      ))}
    </section>
  );
}
