"use client";

import { ArrowRight, Bus, CalendarDays, ChevronDown, ChevronLeft, ChevronRight, CircleAlert, Clock, FileText, MapPin, Minus, Phone, Plus, Send, ShieldCheck, UserRound, Users, Zap } from "lucide-react";
import { useActionState, useEffect, useMemo, useRef, useState } from "react";

import { createVehicleRequest, type VehicleResult } from "@/app/(dashboard)/vehicles/actions";
import { DriverContact } from "@/components/vehicle/driver-contact";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { addDays, atBangkok, formatDayLong, formatDayShort, formatHm, mondayOf } from "@/lib/time";
import { FIRST_MIN, LAST_MIN, MAX_TRIP_DAYS, STEP, findVehicleConflict, itemsOn, resolveVehicleDriver, tripLength, type VehicleBooking, type VehicleInfo } from "@/lib/vehicle";
import { cn } from "@/lib/utils";

const focusRing = "outline-none focus-visible:ring-3 focus-visible:ring-ring/50";
const selectClass = `h-12 w-full appearance-none rounded-md border border-input bg-card px-3.5 pr-10 text-base tabular-nums disabled:opacity-50 ${focusRing}`;
const TIMES = Array.from({ length: (LAST_MIN - FIRST_MIN) / STEP + 1 }, (_, i) => FIRST_MIN + i * STEP);
/** How far ahead a departure day can be picked. */
const AHEAD_DAYS = 120;

function Pick({ id, label, value, onChange, children }: { id: string; label: string; value: string | number; onChange: (v: string) => void; children: React.ReactNode }) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={selectClass}>
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden />
      </div>
    </div>
  );
}

/** An input with a leading icon. The icon is decoration; the visible label above names the field. */
function IconField({ icon: Icon, children }: { icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>; children: React.ReactNode }) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden />
      {children}
    </div>
  );
}
const iconInput = "h-12 rounded-md pl-10 text-base";

/** Days of the week as the app writes them: "จ. 8 ธ.ค." splits into the weekday and the rest. */
const splitDay = (ymd: string) => {
  const [dow, date] = formatDayShort(ymd).split(" ");
  return { dow, date };
};

/** A week of days to pick the departure from. A dot shows whether this vehicle already has a trip that day. */
function DayStrip({ vehicleId, bookings, today, value, onPick }: { vehicleId: string; bookings: VehicleBooking[]; today: string; value: string; onPick: (ymd: string) => void }) {
  const [weekStart, setWeekStart] = useState(() => mondayOf(value));
  const firstWeek = mondayOf(today);
  const lastWeek = mondayOf(addDays(today, AHEAD_DAYS));
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const nav = "grid size-11 place-items-center rounded-md hover:bg-muted disabled:opacity-30 disabled:hover:bg-transparent " + focusRing;
  return (
    <div className="grid gap-2">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 font-medium">
          <CalendarDays className="size-5 text-muted-foreground" aria-hidden />
          วันออกรถ
        </span>
        <div className="flex items-center">
          <button type="button" className={nav} aria-label="สัปดาห์ก่อนหน้า" disabled={weekStart <= firstWeek} onClick={() => setWeekStart(addDays(weekStart, -7))}>
            <ChevronLeft className="size-5" aria-hidden />
          </button>
          <button type="button" className={nav} aria-label="สัปดาห์ถัดไป" disabled={weekStart >= lastWeek} onClick={() => setWeekStart(addDays(weekStart, 7))}>
            <ChevronRight className="size-5" aria-hidden />
          </button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1.5" role="group" aria-label="วันออกรถ">
        {days.map((ymd) => {
          const { dow, date } = splitDay(ymd);
          const past = ymd < today;
          const busy = itemsOn(bookings, vehicleId, ymd).length > 0;
          const on = ymd === value;
          return (
            <button
              key={ymd}
              type="button"
              disabled={past}
              aria-pressed={on}
              aria-label={`${formatDayShort(ymd)} ${busy ? "รถมีการจองแล้วบางช่วง" : "รถว่าง"}`}
              onClick={() => onPick(ymd)}
              className={cn(
                "grid min-h-16 justify-items-center content-center gap-0.5 rounded-lg border py-1.5 text-xs transition-colors disabled:opacity-40",
                focusRing,
                on ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card text-muted-foreground hover:bg-muted",
              )}
            >
              <span>{dow}</span>
              <span className={cn("font-display text-lg leading-none font-semibold tabular-nums", on ? "text-primary-foreground" : "text-foreground")}>{date}</span>
              <span className={cn("size-1.5 rounded-full", past ? "bg-transparent" : busy ? "bg-red-600" : "bg-emerald-600", on && "ring-1 ring-primary-foreground/70")} aria-hidden />
            </button>
          );
        })}
      </div>
      <p className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <span className="size-1.5 rounded-full bg-emerald-600" aria-hidden />
          ว่าง
        </span>
        <span className="flex items-center gap-1">
          <span className="size-1.5 rounded-full bg-red-600" aria-hidden />
          มีจองแล้วบางช่วง
        </span>
      </p>
    </div>
  );
}

/**
 * A row of departure times. A mouse has no sideways wheel, so the arrows page it; the edges fade where more times are hidden
 * so a chip is never cut in half without a hint. It opens on the chosen time.
 */
function TimeChips({ value, onPick }: { value: number; onPick: (min: number) => void }) {
  const row = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ left: false, right: true });
  const measure = () => {
    const box = row.current;
    if (box) setEdge({ left: box.scrollLeft > 4, right: box.scrollLeft + box.clientWidth < box.scrollWidth - 4 });
  };
  useEffect(() => {
    const box = row.current;
    const on = box?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (box && on) box.scrollLeft = on.offsetLeft - box.clientWidth / 2 + on.clientWidth / 2;
    measure();
  }, []);
  const page = (dir: 1 | -1) =>
    row.current?.scrollBy({ left: dir * row.current.clientWidth * 0.8, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  const nav = "grid size-11 place-items-center rounded-md hover:bg-muted disabled:opacity-30 disabled:hover:bg-transparent " + focusRing;
  const fade = edge.left && edge.right ? "[mask-image:linear-gradient(to_right,transparent,#000_1.5rem,#000_calc(100%-1.5rem),transparent)]" : edge.left ? "[mask-image:linear-gradient(to_right,transparent,#000_1.5rem)]" : edge.right ? "[mask-image:linear-gradient(to_left,transparent,#000_1.5rem)]" : "";
  return (
    <div className="grid gap-2">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 font-medium">
          <Clock className="size-5 text-muted-foreground" aria-hidden />
          เวลาออก
        </span>
        <div className="flex items-center">
          <button type="button" className={nav} aria-label="เวลาก่อนหน้า" disabled={!edge.left} onClick={() => page(-1)}>
            <ChevronLeft className="size-5" aria-hidden />
          </button>
          <button type="button" className={nav} aria-label="เวลาถัดไป" disabled={!edge.right} onClick={() => page(1)}>
            <ChevronRight className="size-5" aria-hidden />
          </button>
        </div>
      </div>
      <div ref={row} onScroll={measure} role="group" aria-label="เวลาออก" className={cn("flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]", fade)}>
        {TIMES.map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={m === value}
            onClick={() => onPick(m)}
            className={cn(
              "min-h-11 shrink-0 rounded-lg border px-3.5 tabular-nums transition-colors",
              focusRing,
              m === value ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card hover:bg-muted",
            )}
          >
            {formatHm(m)}
          </button>
        ))}
      </div>
    </div>
  );
}

/** One end of the trip on the ticket: a label, the big time, and the day. */
function Leg({ label, ymd, min, end }: { label: string; ymd: string; min: number; end?: boolean }) {
  return (
    <div className={cn("min-w-0", end && "text-right")}>
      <p className="text-sm opacity-80">{label}</p>
      <p className="font-display text-3xl leading-tight font-semibold tabular-nums">{formatHm(min)}</p>
      <p className="text-sm opacity-80">{formatDayShort(ymd)}</p>
    </div>
  );
}

/**
 * The request form for one vehicle. Departure and return (a day and a time each) are chosen here and are controlled by
 * the page, so the calendar can show them as a highlighted range. It posts the same action whether or not the vehicle needs approval.
 */
export function VehicleForm({
  vehicle,
  bookings,
  today,
  startYmd,
  startMin,
  endYmd,
  endMin,
  onChange,
  onAgain,
  onClear,
}: {
  vehicle: VehicleInfo;
  bookings: VehicleBooking[];
  /** Today in Bangkok, or the shown week's Monday until the clock is read. */
  today: string;
  startYmd: string;
  startMin: number;
  endYmd: string;
  endMin: number;
  onChange: (next: { startYmd?: string; startMin?: number; endYmd?: string; endMin?: number }) => void;
  onAgain: () => void;
  onClear: () => void;
}) {
  const [state, action, pending] = useActionState<VehicleResult, FormData>(createVehicleRequest, null);
  const [passengers, setPassengers] = useState(1);

  const start = atBangkok(startYmd, startMin).getTime();
  const end = atBangkok(endYmd, endMin).getTime();
  const conflict = useMemo(() => (end > start ? findVehicleConflict(bookings, vehicle.id, start, end) : undefined), [bookings, vehicle.id, start, end]);
  const badOrder = end <= start;

  const departDays = Array.from({ length: AHEAD_DAYS }, (_, i) => addDays(today, i));
  if (!departDays.includes(startYmd)) departDays.unshift(startYmd);
  const returnDays = Array.from({ length: MAX_TRIP_DAYS }, (_, i) => addDays(startYmd, i));
  if (!returnDays.includes(endYmd)) returnDays.push(endYmd);

  const driver = resolveVehicleDriver(vehicle);

  if (state?.ok) {
    const wait = state.status === "pending";
    return (
      <div className="grid justify-items-center gap-4 py-6 text-center" role="status">
        <span className={cn("grid size-16 place-items-center rounded-full", wait ? "bg-amber-100 text-amber-900" : "bg-emerald-100 text-emerald-900")}>
          {wait ? <Clock className="size-8" aria-hidden /> : <Zap className="size-8" aria-hidden />}
        </span>
        <h3 className="font-display text-2xl font-semibold">{wait ? "ส่งคำขอแล้ว" : "จองรถเรียบร้อย"}</h3>
        <p className="text-muted-foreground">{state.message}</p>
        <p>
          {vehicle.name}
          <br />
          {formatDayLong(startYmd)} {formatHm(startMin)} น.
          <br />
          ถึง {formatDayLong(endYmd)} {formatHm(endMin)} น.
        </p>
        {driver && (
          <DriverContact
            driver={driver}
            variant="bar"
            hint="ติดต่อคนขับประจำ"
            className="w-full max-w-sm text-left"
          />
        )}
        <Button type="button" className="h-12 w-full max-w-sm" onClick={onAgain}>
          จองรถคันอื่นต่อ
        </Button>
      </div>
    );
  }

  const Status = vehicle.requires_approval ? ShieldCheck : Zap;
  const blocked = Boolean(conflict) || badOrder;

  return (
    <form action={action} className="grid gap-5">
      <input type="hidden" name="vehicle_id" value={vehicle.id} />
      <input type="hidden" name="start_date" value={startYmd} />
      <input type="hidden" name="start_min" value={startMin} />
      <input type="hidden" name="end_date" value={endYmd} />
      <input type="hidden" name="end_min" value={endMin} />

      {/* The trip so far, as a ticket: it follows every choice below */}
      <section aria-label="สรุปทริป" className="grid gap-3 rounded-2xl bg-primary p-4 text-primary-foreground">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <Leg label="ออก" ymd={startYmd} min={startMin} />
          <div className="grid justify-items-center gap-0.5 opacity-90" aria-hidden>
            <Bus className="size-6" />
            <ArrowRight className="size-5" />
          </div>
          <Leg label="กลับ" ymd={endYmd} min={endMin} end />
        </div>
        {!badOrder && <p className="text-center text-sm opacity-90">{tripLength(startYmd, endYmd)}</p>}
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-dashed border-primary-foreground/40 pt-3 text-sm">
          <span className="flex items-center gap-1.5 font-medium">
            <Bus className="size-4" aria-hidden />
            {vehicle.name}
            {vehicle.plate && <span className="font-normal opacity-80">ทะเบียน {vehicle.plate}</span>}
          </span>
          <span className="flex items-center gap-1.5">
            <Status className="size-4" aria-hidden />
            {vehicle.requires_approval ? "ต้องรอ ผอ. อนุมัติ" : "จองแล้วได้ทันที"}
          </span>
        </div>
      </section>

      {conflict && (
        <p role="alert" className="flex items-start gap-2 rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          ช่วงนี้มีคนจอง “{conflict.purpose}” ({conflict.status === "pending" ? "รออนุมัติ" : "จองแล้ว"}) ไว้แล้ว เลือกวันหรือเวลาอื่น
        </p>
      )}
      {badOrder && !conflict && (
        <p role="alert" className="flex items-start gap-2 rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          เวลากลับต้องหลังเวลาออกรถ
        </p>
      )}

      <DayStrip vehicleId={vehicle.id} bookings={bookings} today={today} value={startYmd} onPick={(ymd) => onChange({ startYmd: ymd })} />
      <TimeChips value={startMin} onPick={(m) => onChange({ startMin: m })} />

      <fieldset className="grid gap-3">
        <legend className="mb-1 flex items-center gap-2 font-medium">
          <ArrowRight className="size-5 text-muted-foreground" aria-hidden />
          กลับ
        </legend>
        <div className="grid grid-cols-[1fr_8.5rem] gap-3">
          <Pick id="end-date" label="วัน" value={endYmd} onChange={(v) => onChange({ endYmd: v })}>
            {returnDays.map((d) => (
              <option key={d} value={d}>
                {formatDayShort(d)}
              </option>
            ))}
          </Pick>
          <Pick id="end-min" label="เวลา" value={endMin} onChange={(v) => onChange({ endMin: Number(v) })}>
            {TIMES.map((m) => (
              <option key={m} value={m}>
                {formatHm(m)} น.
              </option>
            ))}
          </Pick>
        </div>
      </fieldset>

      <div className="grid gap-2">
        <Label htmlFor="destination">จุดหมายปลายทาง</Label>
        <IconField icon={MapPin}>
          <Input id="destination" name="destination" required maxLength={200} autoComplete="off" className={iconInput} placeholder="เช่น สนามกีฬาจังหวัด" />
        </IconField>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="purpose">เรื่องที่ไป</Label>
        <IconField icon={FileText}>
          <Input id="purpose" name="purpose" required maxLength={200} autoComplete="off" className={iconInput} placeholder="เช่น พานักกีฬาไปแข่งขัน" />
        </IconField>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="passenger_count">ผู้โดยสาร (คน)</Label>
        <div className="flex items-center justify-between rounded-md border border-input bg-card p-1.5 pl-3">
          <Users className="size-5 text-muted-foreground" aria-hidden />
          <div className="flex items-center gap-2">
            <button type="button" aria-label="ลดผู้โดยสาร" disabled={passengers <= 1} onClick={() => setPassengers((n) => Math.max(1, n - 1))} className={cn("grid size-11 place-items-center rounded-md bg-muted hover:bg-muted/70 disabled:opacity-40", focusRing)}>
              <Minus className="size-5" aria-hidden />
            </button>
            <Input
              id="passenger_count"
              name="passenger_count"
              type="number"
              required
              min={1}
              max={200}
              inputMode="numeric"
              value={passengers}
              onChange={(e) => setPassengers(Math.min(200, Math.max(1, Math.floor(Number(e.target.value)) || 1)))}
              className="h-11 w-16 border-0 bg-transparent px-0 text-center text-base font-semibold tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
            />
            <button type="button" aria-label="เพิ่มผู้โดยสาร" disabled={passengers >= 200} onClick={() => setPassengers((n) => Math.min(200, n + 1))} className={cn("grid size-11 place-items-center rounded-md bg-muted hover:bg-muted/70 disabled:opacity-40", focusRing)}>
              <Plus className="size-5" aria-hidden />
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="contact_phone">เบอร์ติดต่อ</Label>
        <IconField icon={Phone}>
          <Input id="contact_phone" name="contact_phone" type="tel" required inputMode="tel" autoComplete="tel" maxLength={20} className={iconInput} />
        </IconField>
      </div>

      {vehicle.has_driver ? (
        driver ? (
          <DriverContact driver={driver} variant="bar" hint="คนขับประจำ · ไม่ต้องระบุชื่อผู้ขับ" />
        ) : (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <UserRound className="size-4 shrink-0" aria-hidden />
            รถคันนี้มีคนขับประจำ ไม่ต้องระบุผู้ขับ
          </p>
        )
      ) : (
        <div className="grid gap-2">
          <Label htmlFor="driver_name">ชื่อผู้ขับรถ</Label>
          <IconField icon={UserRound}>
            <Input id="driver_name" name="driver_name" required maxLength={100} autoComplete="off" className={iconInput} placeholder="ครูที่ขับรถคันนี้" />
          </IconField>
        </div>
      )}

      {state && !state.ok && (
        <p role="alert" className="text-sm text-destructive">
          {state.message}
        </p>
      )}

      {/* Stays at the bottom of the card while the form scrolls */}
      <div className="sticky bottom-0 -mx-4 -mb-4 flex items-center gap-2 rounded-b-xl border-t border-border bg-card px-4 py-3 sm:-mx-5 sm:-mb-5 sm:px-5">
        <Button type="button" variant="outline" className="h-14 rounded-md px-4 text-base" onClick={onClear}>
          เปลี่ยนรถ
        </Button>
        <Button
          type="submit"
          disabled={pending || blocked}
          className="h-14 flex-1 gap-2 rounded-md bg-orange-600 text-base font-semibold text-black hover:bg-orange-700 hover:text-white disabled:bg-muted disabled:text-muted-foreground"
        >
          <Send className="size-5" aria-hidden />
          {pending ? "กำลังส่ง..." : vehicle.requires_approval ? "ส่งคำขอใช้รถ" : "จองรถ"}
        </Button>
      </div>
    </form>
  );
}
