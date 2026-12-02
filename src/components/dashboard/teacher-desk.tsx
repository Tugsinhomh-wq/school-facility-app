import {
  AlertCircle,
  Check,
  ChevronRight,
  Clock,
  ImageIcon,
  Minus,
  X,
} from "lucide-react";
import Link from "next/link";

import { CancelDays } from "@/components/dashboard/cancel-days";
import { ConfirmToday } from "@/components/dashboard/confirm-today";
import { HOME_ROW_ICON, TONE } from "@/components/dashboard/home-actions";
import type { DayState } from "@/lib/cleaning";
import type { MyDay } from "@/lib/data/cleaning-teacher";
import { partitionHomeItems, type HomeItem } from "@/lib/home-data";
import { addDays, formatDayShort } from "@/lib/time";
import { cn } from "@/lib/utils";

/** What each day of the week shows inside its cell: a short word, and a longer one for screen readers. */
const MARK: Record<DayState, { text: string; full: string; icon: typeof Check | null }> = {
  confirmed: { text: "แล้ว", full: "ยืนยันแล้ว", icon: Check },
  late: { text: "แล้ว", full: "ยืนยันย้อนหลังแล้ว", icon: Check },
  pending: { text: "วันนี้", full: "วันนี้ ยังไม่ยืนยัน", icon: null },
  missed: { text: "ค้าง", full: "ยังไม่ยืนยัน", icon: X },
  off: { text: "หยุด", full: "วันหยุด", icon: Minus },
  future: { text: "", full: "ยังไม่ถึง", icon: null },
};

const CELL_STYLE: Record<DayState, string> = {
  confirmed: "border-emerald-200 bg-emerald-50/75 text-emerald-950",
  late: "border-emerald-200 bg-emerald-50/75 text-emerald-950",
  pending: "border-primary bg-primary/6 text-primary",
  missed: "border-red-200 bg-red-50/75 text-red-900",
  off: "border-border/80 bg-muted/40 text-muted-foreground",
  future: "border-border/80 bg-background text-muted-foreground",
};

/** Mon-Fri as five crisp weekday cells: day label, date number, and status mark. */
function WeekLane({ days, today }: { days: MyDay["days"]; today: string }) {
  return (
    <ol className="grid grid-cols-5 gap-1.5 sm:gap-2" aria-label="การยืนยันเขตรายวันของสัปดาห์นี้">
      {days.map((d) => {
        const [dow, date] = formatDayShort(d.ymd).split(" ");
        const mark = MARK[d.state];
        const isToday = d.ymd === today;
        return (
          <li
            key={d.ymd}
            aria-current={isToday ? "date" : undefined}
            className={cn(
              "flex flex-col items-center justify-between gap-1 rounded-xl border px-1 py-2.5 text-center transition-colors",
              CELL_STYLE[d.state],
              isToday && "ring-1 ring-primary/25",
            )}
          >
            <span className="text-xs font-medium opacity-80">{dow}</span>
            <span
              className={cn(
                "font-display text-xl font-semibold leading-tight tabular-nums sm:text-2xl",
                isToday && "text-primary",
              )}
            >
              {date}
            </span>
            <span className="flex min-h-5 items-center gap-0.5 text-xs font-medium">
              {mark.icon && <mark.icon className="size-3.5 shrink-0" aria-hidden />}
              <span aria-hidden>{mark.text || "—"}</span>
              <span className="sr-only">{mark.full}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** One advised classroom: today's status pill, one-tap confirmation with photo, and Mon-Fri week cells. */
export function CleaningDesk({
  room,
  today,
  outside,
}: {
  room: MyDay;
  today: string;
  outside: boolean;
}) {
  const missed = room.days.filter((d) => d.state === "missed").length;
  const todayDone = room.days.find((d) => d.ymd === today)?.confirmation ?? null;
  // Yesterday sits in this week's strip whenever it was a school day; only a confirmed day can be undone.
  const yesterday = addDays(today, -1);
  const yesterdayDone = room.days.find((d) => d.ymd === yesterday)?.confirmation ?? null;
  const cancellable = [
    ...(todayDone ? [{ ymd: today, word: "วันนี้", hasPhotos: todayDone.photos > 0 }] : []),
    ...(yesterdayDone ? [{ ymd: yesterday, word: "เมื่อวาน", hasPhotos: yesterdayDone.photos > 0 }] : []),
  ];

  const statusPill =
    room.state === "pending"
      ? { label: "ยังไม่ยืนยัน", icon: Clock, className: "border-amber-200 bg-amber-50 text-amber-900" }
      : room.state === "confirmed" || room.state === "late"
        ? { label: "ยืนยันแล้ว", icon: Check, className: "border-emerald-200 bg-emerald-50 text-emerald-900" }
        : {
            label: outside ? "ยังไม่อยู่ในช่วงเช็ก" : "วันหยุด",
            icon: Minus,
            className: "border-border bg-muted text-muted-foreground",
          };

  return (
    <section
      aria-labelledby={`desk-${room.id}`}
      className="rounded-2xl border border-border bg-card p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id={`desk-${room.id}`} className="font-display text-xl font-semibold tracking-tight text-foreground">
            ยืนยันเขตทำความสะอาด
          </h2>
          <p className="mt-0.5 text-base font-medium text-muted-foreground">{room.name}</p>
        </div>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold",
            statusPill.className,
          )}
        >
          <statusPill.icon className="size-3.5" aria-hidden />
          {statusPill.label}
        </span>
      </div>

      <div className="mt-5">
        {room.state === "pending" && <ConfirmToday classroomId={room.id} />}
        {(room.state === "confirmed" || room.state === "late") && (
          <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-4 py-3.5">
            <p className="inline-flex items-center gap-2 font-display text-lg font-semibold text-emerald-950">
              <Check className="size-5 text-emerald-700" aria-hidden />
              ยืนยันเขตวันนี้เรียบร้อยแล้ว
            </p>
            {todayDone && (
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-emerald-900/80">
                <span>โดย {todayDone.byName}</span>
                {todayDone.photos > 0 && (
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <ImageIcon className="size-3.5" aria-hidden />
                    แนบรูปแล้ว {todayDone.photos} รูป
                  </span>
                )}
              </p>
            )}
          </div>
        )}
        {(room.state === "off" || room.state === "future") && (
          <p className="rounded-xl border border-border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
            {outside ? "ยังไม่อยู่ในช่วงเช็ก ไม่ต้องยืนยัน" : "วันนี้เป็นวันหยุด ไม่ต้องยืนยัน"}
          </p>
        )}
      </div>

      <CancelDays classroomId={room.id} days={cancellable} />

      {missed > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200/80 bg-amber-50/80 px-3.5 py-2.5 text-sm text-amber-950">
          <span className="inline-flex items-center gap-2 font-medium tabular-nums">
            <AlertCircle className="size-4 shrink-0 text-amber-700" aria-hidden />
            สัปดาห์นี้มี {missed} วันที่ยังไม่ยืนยัน
          </span>
          <Link
            href="/cleaning"
            className="-my-2 inline-flex min-h-11 items-center rounded-lg px-2 font-semibold text-primary underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            ไปยืนยันย้อนหลัง
          </Link>
        </div>
      )}

      <div className="mt-6 border-t border-border pt-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="text-sm font-medium text-muted-foreground">ความคืบหน้าสัปดาห์นี้</h3>
          <Link
            href="/cleaning"
            className="-my-2 inline-flex min-h-11 items-center rounded-lg px-2 text-xs font-medium text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            ดูทั้งหมด
          </Link>
        </div>
        <WeekLane days={room.days} today={today} />
      </div>
    </section>
  );
}

function QueueRow({ item }: { item: HomeItem }) {
  const Icon = HOME_ROW_ICON[item.key];
  const tone = item.status && TONE[item.status.tone];
  const isUrgent = item.priority === "urgent";
  const isAction = item.priority === "action";
  const countLabel = item.badgeText ?? (item.badgeCount !== undefined ? String(item.badgeCount) : null);

  return (
    <li>
      <Link
        href={item.href}
        className="flex min-h-[4.5rem] items-center gap-3.5 px-5 py-3.5 outline-none transition-colors hover:bg-muted/45 focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/50"
      >
        <span
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-xl",
            isUrgent
              ? "bg-queue-emergency text-queue-emergency-bar"
              : isAction
                ? "bg-primary/10 text-primary"
                : "bg-muted text-muted-foreground",
          )}
        >
          <Icon className="size-5" aria-hidden />
        </span>

        <span className="min-w-0 flex-1">
          <span className="block font-semibold leading-snug text-foreground">{item.title}</span>
          {item.detail && (
            <span className="mt-0.5 block text-sm text-muted-foreground break-words">
              {item.detail}
            </span>
          )}
          {item.progress && (
            <span className="mt-2 block h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-muted">
              <span
                className={cn(
                  "block h-full rounded-full",
                  item.progress.done >= item.progress.total ? "bg-emerald-600" : "bg-primary",
                )}
                style={{
                  width: `${Math.max(Math.round((item.progress.done / Math.max(item.progress.total, 1)) * 100), 3)}%`,
                }}
              />
            </span>
          )}
        </span>

        {countLabel ? (
          <span
            className={cn(
              "inline-flex min-w-8 shrink-0 items-center justify-center rounded-full px-2.5 py-0.5 text-sm font-semibold tabular-nums",
              isUrgent
                ? "bg-queue-emergency text-queue-emergency-bar"
                : "bg-primary/10 text-primary",
            )}
          >
            {countLabel}
          </span>
        ) : (
          item.status &&
          tone && (
            <span
              className={cn(
                "inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-background px-2.5 py-0.5 text-xs font-medium",
                tone.className,
              )}
            >
              <tone.icon className="size-3.5" aria-hidden />
              {item.status.label}
            </span>
          )
        )}

        <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
      </Link>
    </li>
  );
}

/** Priority-grouped work queue & status summary panel. */
export function WorkQueuePanel({
  items,
  title,
  sample,
}: {
  items: HomeItem[];
  title: string;
  sample: boolean;
}) {
  const { actionItems, infoItems } = partitionHomeItems(items);

  return (
    <section
      aria-labelledby="work-queue-h"
      className="overflow-hidden rounded-2xl border border-border bg-card"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-5 pb-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 id="work-queue-h" className="font-display text-xl font-semibold tracking-tight text-foreground">
            {title}
          </h2>
          {sample && (
            <span className="rounded-full border border-border bg-muted/50 px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
              ข้อมูลตัวอย่าง
            </span>
          )}
        </div>
        {!sample && actionItems.length === 0 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
            <Check className="size-3.5" aria-hidden />
            ไม่มีงานค้าง
          </span>
        )}
      </div>

      {actionItems.length > 0 && (
        <div>
          <p className="border-y border-border/80 bg-muted/45 px-5 py-2 text-xs font-semibold text-foreground/80">
            ต้องดำเนินการ ({actionItems.length})
          </p>
          <ul className="divide-y divide-border">
            {actionItems.map((item) => (
              <QueueRow key={item.key} item={item} />
            ))}
          </ul>
        </div>
      )}

      {infoItems.length > 0 && (
        <div>
          {actionItems.length > 0 && (
            <p className="border-y border-border/80 bg-muted/45 px-5 py-2 text-xs font-semibold text-muted-foreground">
              สถานะล่าสุด
            </p>
          )}
          <ul className={cn("divide-y divide-border", actionItems.length === 0 && "border-t border-border")}>
            {infoItems.map((item) => (
              <QueueRow key={item.key} item={item} />
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
