import type { FollowUpCounts } from "./control/follow-up.ts";
import type { TodayCounts } from "./data/cleaning-officer.ts";
import type { MyDay } from "./data/cleaning-teacher.ts";
import type { DashboardBase, RepairsData, RoomsData } from "./data/dashboard.ts";
import type { HomeVehiclesData } from "./data/vehicles.ts";
import { visibleModules } from "./modules.ts";
import { APPROVAL_LABEL, STATUS_LABEL } from "./ticket-meta.ts";
import { bangkokYmd, formatDayShort, formatInstantHm } from "./time.ts";
import type { ApprovalStatus, TicketStatus, UserRole } from "../types/database.ts";

export type HomeTone = "ok" | "alert" | "wait" | "quiet";
export type HomeStatus = { label: string; tone: HomeTone };
export type HomePriority = "urgent" | "action" | "info";
export type HomeRowKind =
  | "mine-cleaning"
  | "repair"
  | "booking"
  | "vehicle"
  | "cleaning"
  | "control-follow-up"
  | "ticket-comments";

export type HomeItem = {
  key: HomeRowKind;
  priority: HomePriority;
  title: string;
  detail?: string;
  status?: HomeStatus;
  badgeCount?: number;
  badgeText?: string;
  progress?: { done: number; total: number };
  href: string;
  /** How many things wait for this person here; the greeting sums them. */
  todo: number;
};

export type HomeAlert = {
  key: "emergency-repair" | "overdue-control";
  title: string;
  detail: string;
  cta: string;
  href: string;
};

export type HomeShortcut = {
  id: string;
  label: string;
  description: string;
  href: string;
};

export type HomeData = {
  base: DashboardBase;
  repairs: RepairsData;
  rooms: RoomsData;
  vehicles: HomeVehiclesData;
  /** Officers only (null for everyone else). */
  counts: TodayCounts;
  mine: { rows: MyDay[]; outside?: boolean; failed?: undefined } | { failed: true };
  /** Improvement measures near or past their due date; null = signed out, an executive, or the load failed (no row). */
  followUp: FollowUpCounts | null;
  /** Staff only: tickets with a comment from someone else not read yet (0 for everyone else). */
  unreadComments: number;
};

export const HOME_TICKET_TONE: Record<TicketStatus, HomeTone> = {
  pending: "wait",
  in_progress: "wait",
  completed: "ok",
  cancelled: "quiet",
};

export const HOME_APPROVAL_TONE: Record<ApprovalStatus, HomeTone> = {
  pending: "wait",
  approved: "ok",
  rejected: "alert",
  revision_requested: "alert",
};

/** getPendingReservations and getHomeVehicles read at most this many; a full page may mean more. */
const PENDING_PAGE = 8;

const isStaffRole = (role?: UserRole | null) =>
  role === "staff" || role === "head" || role === "super_admin";
const isRoomManager = (role?: UserRole | null) =>
  isStaffRole(role) || role === "room_staff";
const isVehicleApprover = (role?: UserRole | null) =>
  role === "executive" || role === "super_admin";

const when = (iso: string) =>
  `${formatDayShort(bangkokYmd(new Date(iso)))} ${formatInstantHm(iso)} น.`;

/**
 * Turns the data the home page loads into prioritized items by role:
 * urgent alerts and pending work appear first, followed by calm reference status.
 */
export function buildHomeItems({
  base,
  repairs,
  rooms,
  vehicles,
  counts,
  mine,
  followUp,
  unreadComments,
}: HomeData): HomeItem[] {
  const role = base.viewer?.role ?? null;
  const items: HomeItem[] = [];

  if (mine.failed) {
    items.push({
      key: "mine-cleaning",
      priority: "urgent",
      title: "เขตทำความสะอาดห้องที่ปรึกษา",
      status: { label: "โหลดไม่สำเร็จ แตะเพื่อลองใหม่", tone: "alert" },
      href: "/cleaning",
      todo: 0,
    });
  } else if (mine.rows.length > 0) {
    const open = mine.rows.filter((r) => r.state === "pending");
    const done = mine.rows.some((r) => r.state === "confirmed" || r.state === "late");
    items.push({
      key: "mine-cleaning",
      priority: open.length > 0 ? "urgent" : "info",
      title: open.length > 0 ? `ยืนยันเขตทำความสะอาด ${open.length} ห้อง` : "เขตทำความสะอาดวันนี้",
      status:
        open.length > 0
          ? { label: "ยังไม่ยืนยัน", tone: "alert" }
          : done
            ? { label: "ยืนยันแล้ว", tone: "ok" }
            : { label: mine.outside ? "ยังไม่อยู่ในช่วงเช็ก" : "วันหยุด", tone: "quiet" },
      detail: (open.length > 0 ? open : mine.rows).map((r) => r.name).join(" · "),
      badgeCount: open.length > 0 ? open.length : undefined,
      href: counts ? "/cleaning?view=mine" : "/cleaning",
      todo: open.length,
    });
  }

  if (isStaffRole(role)) {
    const top = repairs.newestPending;
    const priority: HomePriority =
      base.emergencyOpen > 0 ? "urgent" : base.pending > 0 ? "action" : "info";
    items.push({
      key: "repair",
      priority,
      title: base.pending > 0 ? `แจ้งซ่อมรอรับเรื่อง` : "คิวงานแจ้งซ่อม",
      detail:
        [
          base.emergencyOpen > 0 && `ฉุกเฉิน ${base.emergencyOpen} เรื่อง`,
          top && `ล่าสุด: ${top.title}`,
        ]
          .filter(Boolean)
          .join(" · ") || "ไม่มีงานรอรับเรื่อง",
      badgeCount: base.pending > 0 ? base.pending : undefined,
      status: base.pending === 0 ? { label: "ไม่มีงานค้าง", tone: "ok" } : undefined,
      href: base.pending > 0 ? "/tickets?status=pending" : "/tickets",
      todo: base.pending,
    });
  } else {
    const last = repairs.latest;
    items.push({
      key: "repair",
      priority: "info",
      title: last ? "งานซ่อมล่าสุดของฉัน" : "แจ้งซ่อม",
      status: last ? { label: STATUS_LABEL[last.status], tone: HOME_TICKET_TONE[last.status] } : undefined,
      detail: last ? last.title : "ยังไม่มีรายการแจ้งซ่อม แตะที่นี่เพื่อเปิดหน้าแจ้งซ่อม",
      href: last ? `/tickets/${last.id}` : "/tickets",
      todo: 0,
    });
  }

  if (isRoomManager(role)) {
    const list = rooms.pendingReservations;
    const n = list.length >= PENDING_PAGE ? `${list.length}+` : String(list.length);
    items.push({
      key: "booking",
      priority: list.length > 0 ? "action" : "info",
      title: list.length > 0 ? "คำขอจองห้องรออนุมัติ" : "อนุมัติห้องประชุม",
      detail: list[0] ? `${list[0].room_name} · ${when(list[0].start_time)}` : "ไม่มีคำขอค้างอนุมัติ",
      badgeText: list.length > 0 ? n : undefined,
      badgeCount: list.length > 0 ? list.length : undefined,
      status: list.length === 0 ? { label: "เรียบร้อย", tone: "ok" } : undefined,
      href: "/meeting-rooms",
      todo: list.length,
    });
  } else {
    const list = rooms.myReservations;
    const [last] = list;
    const revisionCount = list.filter((r) => r.status === "revision_requested").length;
    items.push({
      key: "booking",
      priority: revisionCount > 0 ? "action" : "info",
      title: last ? `คำขอจองห้องของฉัน ${list.length} รายการ` : "จองห้องประชุม",
      status: last && { label: APPROVAL_LABEL[last.status], tone: HOME_APPROVAL_TONE[last.status] },
      detail: last ? `${last.room_name} · ${when(last.start_time)}` : "ยังไม่มีคำขอ แตะเพื่อขอใช้ห้อง",
      badgeCount: revisionCount > 0 ? revisionCount : undefined,
      href: "/meeting-rooms",
      todo: revisionCount,
    });
  }

  if (vehicles.failed) {
    items.push({
      key: "vehicle",
      priority: "urgent",
      title: "จองรถโรงเรียน",
      status: { label: "โหลดไม่สำเร็จ แตะเพื่อลองใหม่", tone: "alert" },
      href: "/vehicles",
      todo: 0,
    });
  } else if (isVehicleApprover(role)) {
    const list = vehicles.pendingRequests;
    const n = list.length >= PENDING_PAGE ? `${list.length}+` : String(list.length);
    items.push({
      key: "vehicle",
      priority: list.length > 0 ? "action" : "info",
      title: list.length > 0 ? "คำขอจองรถรออนุมัติ" : "อนุมัติการใช้รถ",
      detail: list[0]
        ? `${list[0].vehicle_name} · ${list[0].destination} · ${when(list[0].start_time)}`
        : "ไม่มีคำขอค้างอนุมัติ",
      badgeText: list.length > 0 ? n : undefined,
      badgeCount: list.length > 0 ? list.length : undefined,
      status: list.length === 0 ? { label: "เรียบร้อย", tone: "ok" } : undefined,
      href: "/vehicles",
      todo: list.length,
    });
  } else {
    const trips = vehicles.myTrips;
    const [nextTrip] = trips;
    const revisionCount = trips.filter((t) => t.status === "revision_requested").length;
    items.push({
      key: "vehicle",
      priority: revisionCount > 0 ? "action" : "info",
      title: nextTrip
        ? trips.length > 1
          ? `ทริปจองรถของฉัน ${trips.length} รายการ`
          : "ทริปจองรถของฉัน"
        : "จองรถโรงเรียน",
      status: nextTrip && {
        label: APPROVAL_LABEL[nextTrip.status],
        tone: HOME_APPROVAL_TONE[nextTrip.status],
      },
      detail: nextTrip
        ? `${nextTrip.vehicle_name} · ${nextTrip.destination} · ${when(nextTrip.start_time)}`
        : "ยังไม่มีรายการเดินทาง แตะเพื่อขอใช้รถ",
      badgeCount: revisionCount > 0 ? revisionCount : undefined,
      href: "/vehicles",
      todo: revisionCount,
    });
  }

  if (counts) {
    if ("failed" in counts) {
      items.push({
        key: "cleaning",
        priority: "urgent",
        title: "เขตทำความสะอาด",
        status: { label: "โหลดไม่สำเร็จ แตะเพื่อลองใหม่", tone: "alert" },
        href: "/cleaning",
        todo: 0,
      });
    } else {
      const quiet = counts.off || counts.outside;
      const missing = quiet ? 0 : Math.max(0, counts.total - counts.confirmed);
      items.push({
        key: "cleaning",
        priority: missing > 0 ? "action" : "info",
        title:
          quiet || counts.total === 0
            ? "เขตทำความสะอาด"
            : missing > 0
              ? "ห้องเรียนยังไม่ยืนยันเขต"
              : "เขตทำความสะอาดวันนี้",
        detail:
          counts.total === 0
            ? "ยังไม่มีห้องเรียนในภาคเรียนนี้"
            : counts.outside
              ? "ยังไม่อยู่ในช่วงเช็ก ไม่ต้องยืนยัน"
              : counts.off
                ? "วันนี้เป็นวันหยุด ไม่ต้องยืนยัน"
                : `ยืนยันแล้ว ${counts.confirmed} / ${counts.total} ห้อง`,
        badgeCount: missing > 0 ? missing : undefined,
        status:
          !quiet && counts.total > 0 && missing === 0
            ? { label: "ครบทุกห้องแล้ว", tone: "ok" }
            : undefined,
        progress: !quiet && counts.total > 0 ? { done: counts.confirmed, total: counts.total } : undefined,
        href: missing > 0 ? "/cleaning?only=missing" : "/cleaning",
        todo: missing,
      });
    }
  }

  // Anyone who can open /control (not an executive, not signed out); RLS limits whose measures are counted.
  if (followUp && followUp.alert > 0) {
    items.push({
      key: "control-follow-up",
      priority: followUp.overdue > 0 ? "urgent" : "action",
      title: "มาตรการควบคุมภายในใกล้หรือเกินกำหนด",
      detail: `เกินกำหนด ${followUp.overdue} · ใกล้ถึง ${followUp.soon}`,
      badgeCount: followUp.alert,
      href: "/control/follow-up",
      todo: followUp.alert,
    });
  }

  if (isStaffRole(role) && unreadComments > 0) {
    items.push({
      key: "ticket-comments",
      priority: "action",
      title: "ใบแจ้งซ่อมมีความเห็นใหม่",
      detail: "ดูแถวที่มีป้าย ความเห็นใหม่ ในรายการ",
      badgeCount: unreadComments,
      href: "/tickets",
      todo: unreadComments,
    });
  }

  return items;
}

const PRIORITY_RANK: Record<HomePriority, number> = { urgent: 0, action: 1, info: 2 };

/** Splits home items into urgent/actionable tasks (sorted urgent-first) and calm reference status. */
export function partitionHomeItems(items: HomeItem[]): {
  actionItems: HomeItem[];
  infoItems: HomeItem[];
} {
  const actionItems = items
    .filter((i) => i.priority !== "info")
    .sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);
  const infoItems = items.filter((i) => i.priority === "info");
  return { actionItems, infoItems };
}

/** High-visibility alert callouts shown at the top of the workspace when immediate attention is needed. */
export function buildHomeAlerts({
  role,
  base,
  repairs,
  followUp,
}: {
  role: UserRole | null;
  base: DashboardBase;
  repairs: RepairsData;
  followUp: FollowUpCounts | null;
}): HomeAlert[] {
  const alerts: HomeAlert[] = [];
  if (isStaffRole(role) && base.emergencyOpen > 0) {
    alerts.push({
      key: "emergency-repair",
      title: `มีงานแจ้งซ่อมฉุกเฉินค้างอยู่ ${base.emergencyOpen} เรื่อง`,
      detail: repairs.newestPending
        ? `รายการรอรับล่าสุด: ${repairs.newestPending.title}`
        : "ตรวจสอบและมอบหมายงานเร่งด่วนในคิวแจ้งซ่อม",
      cta: "ดูงานฉุกเฉิน",
      href: "/tickets?urgency=emergency",
    });
  }
  if (followUp && followUp.overdue > 0) {
    alerts.push({
      key: "overdue-control",
      title: `มาตรการควบคุมภายในเกินกำหนด ${followUp.overdue} รายการ`,
      detail:
        followUp.soon > 0
          ? `และใกล้ถึงกำหนดอีก ${followUp.soon} รายการ`
          : "อัปเดตผลการดำเนินงานเพื่อปิดรายการค้าง",
      cta: "ติดตามผล",
      href: "/control/follow-up",
    });
  }
  return alerts;
}

const SHORTCUT_DESC: Record<string, string> = {
  repair: "แจ้งปัญหาอาคารและติดตามงานซ่อม",
  rooms: "ดูตารางว่างและยื่นคำขอใช้ห้อง",
  vehicles: "เช็กคิวรถตู้ สองแถว และรถกระบะ",
  cleaning: "ยืนยันเขตประจำวันและดูสถานะ",
  census: "ข้อมูลห้องเรียนและรายชื่อนักเรียน",
  control: "ประเมินความเสี่ยงและติดตาม ปค.",
  memos: "จัดทำและส่งออกบันทึกข้อความราชการ",
  summary: "สถิติภาพรวมสำหรับผู้บริหาร",
};

/** Role-scoped module shortcuts surfaced directly on the home workspace. */
export function homeShortcuts(role: UserRole | null): HomeShortcut[] {
  const list: HomeShortcut[] = visibleModules(role)
    .filter((m): m is typeof m & { href: string } => Boolean(m.href))
    .map((m) => ({
      id: m.id,
      label: m.label,
      description: SHORTCUT_DESC[m.id] ?? m.label,
      href: m.href,
    }));

  if (role !== null && role !== "user" && role !== "cleaning_staff") {
    list.push({
      id: "memos",
      label: "บันทึกข้อความ",
      description: SHORTCUT_DESC.memos,
      href: "/memos",
    });
  }
  if (role === "super_admin") {
    list.push({
      id: "summary",
      label: "สรุปภาพรวม",
      description: SHORTCUT_DESC.summary,
      href: "/summary",
    });
  }

  return list;
}
