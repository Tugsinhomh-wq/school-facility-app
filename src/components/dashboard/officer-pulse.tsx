import { Car, DoorOpen, Sparkles, Wrench, type LucideIcon } from "lucide-react";
import Link from "next/link";

import type { TodayCounts } from "@/lib/data/cleaning-officer";
import type { DashboardBase, RoomsData } from "@/lib/data/dashboard";
import type { HomeVehiclesData } from "@/lib/data/vehicles";
import type { UserRole } from "@/types/database";
import { cn } from "@/lib/utils";

type PulseSlot = {
  key: string;
  label: string;
  value: string;
  note: string;
  href: string;
  icon: LucideIcon;
  tone: "default" | "alert" | "ok";
  progress?: number;
};

const isStaffRole = (role?: UserRole | null) =>
  role === "staff" || role === "head" || role === "super_admin";
const isRoomManager = (role?: UserRole | null) =>
  isStaffRole(role) || role === "room_staff";
const isVehicleApprover = (role?: UserRole | null) =>
  role === "executive" || role === "super_admin";

const GRID_COLS: Record<number, string> = {
  1: "grid-cols-1",
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-3",
  4: "sm:grid-cols-2 lg:grid-cols-4",
};

/** Compact segmented status strip shown to operational officers and managers. */
export function OfficerPulse({
  role,
  base,
  rooms,
  vehicles,
  counts,
}: {
  role: UserRole | null;
  base: DashboardBase;
  rooms: RoomsData;
  vehicles: HomeVehiclesData;
  counts: TodayCounts;
}) {
  const slots: PulseSlot[] = [];

  if (isStaffRole(role)) {
    slots.push({
      key: "repairs",
      label: "แจ้งซ่อมรอรับเรื่อง",
      value: String(base.pending),
      note:
        base.emergencyOpen > 0
          ? `ฉุกเฉิน ${base.emergencyOpen} เรื่อง`
          : base.pending > 0
            ? "รอเจ้าหน้าที่รับงาน"
            : "ไม่มีงานรอรับเรื่อง",
      href: base.pending > 0 ? "/tickets?status=pending" : "/tickets",
      icon: Wrench,
      tone: base.emergencyOpen > 0 ? "alert" : base.pending === 0 ? "ok" : "default",
    });
  }

  if (isRoomManager(role)) {
    const count = rooms.pendingReservations.length;
    slots.push({
      key: "rooms",
      label: "จองห้องรออนุมัติ",
      value: count >= 8 ? "8+" : String(count),
      note: count > 0 ? "รอพิจารณาอนุมัติ" : "ไม่มีคำขอค้างอนุมัติ",
      href: "/meeting-rooms",
      icon: DoorOpen,
      tone: count === 0 ? "ok" : "default",
    });
  }

  if (isVehicleApprover(role) && !vehicles.failed) {
    const count = vehicles.pendingRequests.length;
    slots.push({
      key: "vehicles",
      label: "จองรถรออนุมัติ",
      value: count >= 8 ? "8+" : String(count),
      note: count > 0 ? "รอพิจารณาอนุมัติ" : "ไม่มีคำขอค้างอนุมัติ",
      href: "/vehicles",
      icon: Car,
      tone: count === 0 ? "ok" : "default",
    });
  }

  if (counts && !("failed" in counts)) {
    const quiet = counts.off || counts.outside;
    const pct =
      !quiet && counts.total > 0
        ? Math.min(100, Math.round((counts.confirmed / counts.total) * 100))
        : undefined;
    const missing = quiet ? 0 : Math.max(0, counts.total - counts.confirmed);
    slots.push({
      key: "cleaning",
      label: "ยืนยันเขตวันนี้",
      value: quiet
        ? counts.outside
          ? "นอกช่วง"
          : "วันหยุด"
        : `${counts.confirmed}/${counts.total}`,
      note:
        counts.total === 0
          ? "ยังไม่มีห้องเรียนในภาคเรียนนี้"
          : counts.outside
            ? "ยังไม่อยู่ในช่วงเช็ก"
            : counts.off
              ? "ไม่ต้องยืนยันวันนี้"
              : missing > 0
                ? `ยังไม่ยืนยัน ${missing} ห้อง`
                : "ครบทุกห้องแล้ว",
      href: missing > 0 ? "/cleaning?only=missing" : "/cleaning",
      icon: Sparkles,
      tone: !quiet && counts.total > 0 && missing === 0 ? "ok" : "default",
      progress: pct,
    });
  }

  if (slots.length === 0) return null;

  return (
    <section aria-label="ภาพรวมงานประจำวัน">
      <div
        className={cn(
          "grid divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card sm:divide-x sm:divide-y-0",
          GRID_COLS[Math.min(slots.length, 4)],
        )}
      >
        {slots.map((slot) => {
          const Icon = slot.icon;
          return (
            <Link
              key={slot.key}
              href={slot.href}
              className="flex min-h-[5.75rem] flex-col justify-between gap-2 px-4 py-4 outline-none transition-colors hover:bg-muted/45 focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/50"
            >
              <span className="flex items-center justify-between gap-2 text-xs font-medium text-muted-foreground">
                <span className="truncate">{slot.label}</span>
                <Icon className="size-4 shrink-0 text-primary" aria-hidden />
              </span>
              <div>
                <p className="font-display text-2xl font-semibold tracking-tight tabular-nums text-foreground">
                  {slot.value}
                </p>
                <p
                  className={cn(
                    "mt-0.5 text-xs font-medium",
                    slot.tone === "alert"
                      ? "text-queue-emergency-bar"
                      : slot.tone === "ok"
                        ? "text-emerald-800"
                        : "text-muted-foreground",
                  )}
                >
                  {slot.note}
                </p>
                {slot.progress !== undefined && (
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn(
                        "h-full rounded-full transition-[width]",
                        slot.progress >= 100 ? "bg-emerald-600" : "bg-primary",
                      )}
                      style={{ width: `${Math.max(slot.progress, 3)}%` }}
                    />
                  </div>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
