import { Car, DoorOpen, LogIn, Wrench } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import type { Viewer } from "@/lib/data/dashboard";
import { ROLE_LABEL } from "@/lib/ticket-meta";
import { formatDayLong } from "@/lib/time";
import { cn } from "@/lib/utils";

/** Workspace header: leads with the daily status headline, followed by date, viewer identity, and quick actions. */
export function HomeHeader({
  today,
  viewer,
  todo,
  failed,
}: {
  today: string;
  viewer: Viewer | null;
  todo: number;
  failed: boolean;
}) {
  const heading = !viewer
    ? "สำนักงานออนไลน์"
    : failed
      ? "งานของวันนี้"
      : todo > 0
        ? `วันนี้ยังมี ${todo} รายการต้องดำเนินการ`
        : "งานวันนี้เรียบร้อยแล้ว";

  return (
    <header className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-balance text-foreground sm:text-3xl">
          {heading}
        </h1>
        <p className="mt-1.5 flex flex-col gap-1 text-sm text-muted-foreground sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-2">
          <span>{formatDayLong(today)}</span>
          {viewer ? (
            <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
              <span aria-hidden className="hidden text-border sm:inline">
                •
              </span>
              <span className="font-medium text-foreground">{viewer.name}</span>
              <span className="inline-flex items-center rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-foreground/80">
                {ROLE_LABEL[viewer.role]}
              </span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-x-2">
              <span aria-hidden className="hidden text-border sm:inline">
                •
              </span>
              <span>ข้อมูลตัวอย่าง — เข้าสู่ระบบเพื่อดูงานของคุณ</span>
            </span>
          )}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {viewer ? (
          <>
            <Link
              href="/tickets"
              className={cn(
                buttonVariants({ variant: "outline" }),
                "min-h-11 gap-2 rounded-lg border-primary/25 bg-primary/8 px-3.5 text-sm font-medium text-primary hover:bg-primary/14 hover:text-primary",
              )}
            >
              <Wrench className="size-4" aria-hidden />
              แจ้งซ่อม
            </Link>
            <Link
              href="/meeting-rooms"
              className={cn(
                buttonVariants({ variant: "outline" }),
                "min-h-11 gap-2 rounded-lg px-3.5 text-sm font-medium",
              )}
            >
              <DoorOpen className="size-4" aria-hidden />
              จองห้อง
            </Link>
            <Link
              href="/vehicles"
              className={cn(
                buttonVariants({ variant: "outline" }),
                "min-h-11 gap-2 rounded-lg px-3.5 text-sm font-medium",
              )}
            >
              <Car className="size-4" aria-hidden />
              จองรถ
            </Link>
          </>
        ) : (
          <Link
            href="/login"
            className={cn(
              buttonVariants({ variant: "default" }),
              "min-h-11 gap-2 rounded-lg px-5 text-sm font-semibold",
            )}
          >
            <LogIn className="size-4" aria-hidden />
            เข้าสู่ระบบ
          </Link>
        )}
      </div>
    </header>
  );
}
