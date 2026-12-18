import { ChevronLeft, ChevronRight, Package, Users } from "lucide-react";
import Link from "next/link";

import { PrintButton } from "@/components/control/print-button";
import type { Booking, RoomInfo } from "@/lib/data/rooms";
import { itemsOn, type PrepItem } from "@/lib/meeting-prep";
import { weekDays } from "@/lib/meeting-view";
import { addDays, formatDateShort, formatDayLong, formatDayShort, formatHm } from "@/lib/time";
import { cn } from "@/lib/utils";

export type PrepView = "day" | "week" | "print";
export type PrintBy = "day" | "room";

const focusRing = "outline-none focus-visible:ring-3 focus-visible:ring-ring/50";
const textLink = cn("inline-flex min-h-11 items-center gap-1 text-sm text-primary underline-offset-4 hover:underline", focusRing);

const href = (view: PrepView, day: string, by?: PrintBy) =>
  `/meeting-rooms/prep?view=${view}&day=${day}${view === "print" && by ? `&by=${by}` : ""}`;

const timeOf = (i: PrepItem) => `${formatHm(i.start)}–${formatHm(i.end)} น.`;
const spill = (i: PrepItem) => [i.fromEarlier && "ต่อจากวันก่อน", i.intoLater && "ต่อถึงวันถัดไป"].filter(Boolean).join(", ");
const dayLabel = (ymd: string) => formatDayLong(ymd).replace(/ \d{4}$/, "");

function PendingTag({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-full border border-dashed border-amber-700 px-2 py-0.5 text-xs font-medium text-amber-800 dark:text-amber-300", className)}>
      รออนุมัติ
    </span>
  );
}

/** Head count and equipment, the two things the prep team sets the room up for. */
function PrepFacts({ item, compact }: { item: PrepItem; compact?: boolean }) {
  if (item.attendees === null && item.equipment === null) return <p className="text-sm text-muted-foreground">ไม่ได้ระบุจำนวนคนหรืออุปกรณ์</p>;
  return (
    <ul className={cn("space-y-1 text-sm", compact && "text-xs")}>
      {item.attendees !== null && (
        <li className="flex items-start gap-1.5">
          <Users aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <span className="tabular-nums">{item.attendees} คน</span>
        </li>
      )}
      {item.equipment && (
        <li className="flex items-start gap-1.5">
          <Package aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <span>{item.equipment}</span>
        </li>
      )}
    </ul>
  );
}

export function PrepSchedule({
  rooms,
  bookings,
  view,
  by,
  day,
  today,
  weekStart,
  showPrep,
  sample,
}: {
  rooms: RoomInfo[];
  bookings: Booking[];
  view: PrepView;
  by: PrintBy;
  day: string;
  today: string;
  weekStart: string;
  showPrep: boolean;
  sample: boolean;
}) {
  const days = weekDays(weekStart);
  const byDay = new Map(days.map((d) => [d, itemsOn(bookings, d, rooms)]));
  const roomName = new Map(rooms.map((r) => [r.id, r.name]));
  const tabs: [PrepView, string][] = [
    ["day", "รายวัน"],
    ["week", "ทั้งสัปดาห์"],
    ["print", "พิมพ์ใบงาน"],
  ];

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1 print:hidden">
        <div>
          <p className="text-sm text-muted-foreground">
            สัปดาห์ {formatDateShort(days[0])} ถึง {formatDateShort(days[6])}
            {sample && <span className="ml-2 rounded-full border border-border px-2 py-0.5 text-xs">ข้อมูลตัวอย่าง</span>}
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight">ตารางใช้ห้องประชุม</h1>
          <p className="mt-1 max-w-[60ch] text-sm text-muted-foreground">
            {showPrep ? "ห้องไหนใช้เมื่อไร ใช้กี่คน ขออุปกรณ์อะไร สำหรับจัดเตรียมห้องล่วงหน้า" : "ห้องไหนใช้เมื่อไร โดยใคร ใช้ทำอะไร"}
          </p>
        </div>
        <Link href="/meeting-rooms" className={textLink}>
          ไปหน้าจองห้อง
        </Link>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <nav aria-label="มุมมอง" className="inline-flex rounded-lg border border-border bg-muted/40 p-1">
          {tabs.map(([v, label]) => (
            <Link
              key={v}
              href={href(v, day, by)}
              aria-current={v === view ? "page" : undefined}
              className={cn(
                "inline-flex min-h-10 items-center rounded-md px-4 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground",
                v === view && "bg-card text-foreground shadow-sm",
                focusRing,
              )}
            >
              {label}
            </Link>
          ))}
        </nav>
        <nav aria-label="สัปดาห์" className="flex items-center gap-1 text-sm">
          <Link href={href(view, addDays(day, -7), by)} className={textLink} aria-label="สัปดาห์ก่อน">
            <ChevronLeft aria-hidden className="size-4" />
            สัปดาห์ก่อน
          </Link>
          <Link href={href(view, today, by)} className={cn(textLink, "px-3")}>
            วันนี้
          </Link>
          <Link href={href(view, addDays(day, 7), by)} className={textLink} aria-label="สัปดาห์ถัดไป">
            สัปดาห์ถัดไป
            <ChevronRight aria-hidden className="size-4" />
          </Link>
        </nav>
      </div>

      {view === "day" && <DayView days={days} byDay={byDay} day={day} today={today} roomName={roomName} showPrep={showPrep} />}
      {view === "week" && <WeekView days={days} byDay={byDay} today={today} rooms={rooms} showPrep={showPrep} />}
      {view === "print" && <PrintView days={days} byDay={byDay} rooms={rooms} roomName={roomName} day={day} by={by} showPrep={showPrep} />}
    </div>
  );
}

type Shared = { days: string[]; byDay: Map<string, PrepItem[]>; showPrep: boolean };

function DayView({ days, byDay, day, today, roomName, showPrep }: Shared & { day: string; today: string; roomName: Map<string, string> }) {
  const items = byDay.get(day) ?? [];
  return (
    <section aria-labelledby="prep-day-h" className="space-y-4">
      <nav aria-label="เลือกวัน" className="grid grid-cols-7 gap-1">
        {days.map((d) => {
          const n = byDay.get(d)?.length ?? 0;
          const [dow, date, month] = formatDayShort(d).split(" ");
          return (
            <Link
              key={d}
              href={href("day", d)}
              aria-current={d === day ? "date" : undefined}
              aria-label={`${dayLabel(d)} ${n === 0 ? "ไม่มีการจอง" : `${n} รายการ`}`}
              className={cn(
                "flex min-h-16 min-w-0 flex-col items-center justify-center rounded-lg border px-1 py-1.5 text-center transition-colors",
                d === day ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-primary/50",
                focusRing,
              )}
            >
              <span className={cn("text-xs", d === day ? "text-primary-foreground/80" : "text-muted-foreground")}>
                {d === today ? "วันนี้" : dow}
              </span>
              <span className="text-lg font-semibold leading-tight tabular-nums">
                {date} <span className="hidden text-xs font-normal sm:inline">{month}</span>
              </span>
              <span className={cn("text-xs tabular-nums", d === day ? "text-primary-foreground/80" : n === 0 ? "text-muted-foreground" : "text-foreground")}>
                {n === 0 ? "ว่าง" : n}
                {n > 0 && <span className="hidden sm:inline"> รายการ</span>}
              </span>
            </Link>
          );
        })}
      </nav>

      <h2 id="prep-day-h" className="font-display text-xl font-semibold">
        {day === today && "วันนี้ "}
        {dayLabel(day)}
      </h2>

      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">{day === today ? "วันนี้ไม่มีการจองห้องประชุม" : "วันนั้นไม่มีการจองห้องประชุม"}</p>
      ) : (
        <ol className="divide-y divide-border rounded-xl border border-border bg-card">
          {items.map((i) => (
            <li
              key={i.id}
              className={cn(
                "grid gap-x-6 gap-y-2 px-4 py-4 sm:px-5",
                showPrep ? "md:grid-cols-[9rem_11rem_minmax(0,1fr)_minmax(0,16rem)]" : "md:grid-cols-[9rem_11rem_minmax(0,1fr)]",
              )}
            >
              <div className="flex flex-wrap items-baseline gap-x-3 md:contents">
                <div>
                  <p className="text-lg font-semibold tabular-nums">{timeOf(i)}</p>
                  {spill(i) && <p className="text-xs text-muted-foreground">{spill(i)}</p>}
                </div>
                <p className="font-medium md:pt-0.5">{roomName.get(i.roomId) ?? "ห้องที่ปิดไปแล้ว"}</p>
              </div>
              <div className="min-w-0 md:pt-0.5">
                <p className="font-medium break-words">
                  {i.purpose}
                  {i.pending && <PendingTag className="ml-2 align-middle" />}
                </p>
                {i.applicant && <p className="text-sm text-muted-foreground">ผู้ขอ {i.applicant}</p>}
              </div>
              {showPrep && (
                <div className="md:pt-1">
                  <PrepFacts item={i} />
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function WeekView({ days, byDay, today, rooms, showPrep }: Shared & { today: string; rooms: RoomInfo[] }) {
  return (
    <section aria-label="การใช้ห้องทั้งสัปดาห์" className="space-y-3">
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full min-w-[60rem] table-fixed border-collapse text-sm">
          <caption className="sr-only">การจองของทุกห้องในสัปดาห์นี้ เรียงตามเวลา</caption>
          <thead>
            <tr className="border-b border-border bg-muted/50">
              <th scope="col" className="w-36 px-3 py-3 text-left font-medium text-muted-foreground">
                ห้อง
              </th>
              {days.map((d) => (
                <th key={d} scope="col" className="px-2 py-2 text-left font-medium">
                  <Link href={href("day", d)} className={cn("block rounded-md px-1 py-1 hover:underline", d === today ? "text-primary" : "text-muted-foreground", focusRing)}>
                    {d === today ? `วันนี้ ${formatDayShort(d).split(" ").slice(1).join(" ")}` : formatDayShort(d)}
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rooms.map((room) => (
              <tr key={room.id} className="border-b border-border align-top last:border-0">
                <th scope="row" className="px-3 py-3 text-left font-medium">
                  {room.name}
                  {room.capacity && <span className="block text-xs font-normal text-muted-foreground">{room.capacity} ที่นั่ง</span>}
                </th>
                {days.map((d) => {
                  const list = (byDay.get(d) ?? []).filter((i) => i.roomId === room.id);
                  return (
                    <td key={d} className={cn("border-l border-border px-2 py-2", d === today && "bg-primary/5")}>
                      {list.length === 0 ? (
                        <span className="sr-only">ว่าง</span>
                      ) : (
                        <ul className="space-y-1.5">
                          {list.map((i) => (
                            <li key={i.id} className={cn("rounded-md px-2 py-1.5", i.pending ? "border border-dashed border-amber-700" : "bg-muted")}>
                              <p className="font-semibold tabular-nums">
                                {formatHm(i.start)}–{formatHm(i.end)}
                              </p>
                              <p className="line-clamp-2 break-words" title={i.purpose}>
                                {i.purpose}
                              </p>
                              {i.pending && <p className="text-xs font-medium text-amber-800 dark:text-amber-300">รออนุมัติ</p>}
                              {showPrep && i.attendees !== null && <p className="text-xs text-muted-foreground tabular-nums">{i.attendees} คน</p>}
                            </li>
                          ))}
                        </ul>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <i aria-hidden className="inline-block h-3 w-4 rounded-sm bg-muted ring-1 ring-border" />
          อนุมัติแล้ว
        </span>
        <span className="inline-flex items-center gap-1.5">
          <i aria-hidden className="inline-block h-3 w-4 rounded-sm border border-dashed border-amber-700" />
          รออนุมัติ
        </span>
        <span>กดชื่อวันเพื่อดูรายละเอียด{showPrep && " อุปกรณ์ที่ขอ"}ของวันนั้น</span>
      </p>
    </section>
  );
}

const cell = "border border-black px-2 py-1 align-top break-words";
const head = "border border-black bg-neutral-200 px-2 py-1 text-left font-bold [print-color-adjust:exact]";

function PrintTable({ rows, first, showPrep }: { rows: { key: string; firstCol: string; item: PrepItem; second?: string }[]; first: string; showPrep: boolean }) {
  return (
    <table className="w-full border-collapse text-sm">
      <thead>
        <tr>
          <th scope="col" className={cn(head, "w-28")}>{first}</th>
          <th scope="col" className={cn(head, "w-28")}>เวลา</th>
          <th scope="col" className={head}>เรื่อง / ผู้ขอ</th>
          {showPrep && <th scope="col" className={cn(head, "w-20")}>จำนวนคน</th>}
          {showPrep && <th scope="col" className={cn(head, "w-[30%]")}>อุปกรณ์ที่ขอ</th>}
        </tr>
      </thead>
      <tbody>
        {rows.map(({ key, firstCol, item: i }) => (
          <tr key={key} className="break-inside-avoid">
            <td className={cell}>{firstCol}</td>
            <td className={cn(cell, "tabular-nums")}>
              {formatHm(i.start)}–{formatHm(i.end)}
              {spill(i) && <span className="block text-xs">{spill(i)}</span>}
            </td>
            <td className={cell}>
              {i.purpose}
              {i.pending && <span className="font-bold"> (รออนุมัติ)</span>}
              {i.applicant && <span className="block text-xs">ผู้ขอ {i.applicant}</span>}
            </td>
            {showPrep && <td className={cn(cell, "text-center tabular-nums")}>{i.attendees ?? "-"}</td>}
            {showPrep && <td className={cell}>{i.equipment ?? "-"}</td>}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function PrintView({ days, byDay, rooms, roomName, day, by, showPrep }: Shared & { rooms: RoomInfo[]; roomName: Map<string, string>; day: string; by: PrintBy }) {
  const sections =
    by === "day"
      ? days
          .map((d) => ({
            key: d,
            title: formatDayLong(d),
            first: "ห้อง",
            rows: (byDay.get(d) ?? []).map((i) => ({ key: `${d}-${i.id}`, firstCol: roomName.get(i.roomId) ?? "-", item: i })),
          }))
          .filter((s) => s.rows.length > 0)
      : rooms
          .map((r) => ({
            key: r.id,
            title: `${r.name} สัปดาห์ ${formatDateShort(days[0])} ถึง ${formatDateShort(days[6])}`,
            first: "วัน",
            rows: days.flatMap((d) =>
              (byDay.get(d) ?? []).filter((i) => i.roomId === r.id).map((i) => ({ key: `${d}-${i.id}`, firstCol: formatDayShort(d), item: i })),
            ),
          }))
          .filter((s) => s.rows.length > 0);

  return (
    <section aria-label="ใบงานสำหรับพิมพ์" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <nav aria-label="จัดหน้าใบงาน" className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted-foreground">จัดหน้า</span>
          {(
            [
              ["day", "หนึ่งหน้าต่อวัน (ทุกห้อง)"],
              ["room", "หนึ่งหน้าต่อห้อง (ทั้งสัปดาห์)"],
            ] as [PrintBy, string][]
          ).map(([b, label]) => (
            <Link
              key={b}
              href={href("print", day, b)}
              aria-current={b === by ? "page" : undefined}
              className={cn(
                "inline-flex min-h-10 items-center rounded-full border px-3.5 transition-colors",
                b === by ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-primary/50",
                focusRing,
              )}
            >
              {label}
            </Link>
          ))}
        </nav>
        <PrintButton />
      </div>
      <p className="text-sm text-muted-foreground print:hidden">
        แสดงเฉพาะ{by === "day" ? "วัน" : "ห้อง"}ที่มีการจอง {sections.length} หน้า ตัวอย่างด้านล่างคือหน้าตาที่จะพิมพ์ออกมา
      </p>

      {sections.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">สัปดาห์นี้ไม่มีการจองห้องประชุม</p>
      ) : (
        <div className="space-y-8 rounded-xl border border-border bg-white p-6 text-black print:space-y-0 print:rounded-none print:border-0 print:p-0">
          {sections.map((s) => (
            <article key={s.key} className="break-after-page last:break-after-auto">
              <h2 className="mb-1 text-lg font-bold">{showPrep ? "ใบงานเตรียมห้องประชุม" : "ตารางใช้ห้องประชุม"}</h2>
              <p className="mb-3 font-bold">{s.title}</p>
              <PrintTable rows={s.rows} first={s.first} showPrep={showPrep} />
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
