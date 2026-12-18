import type { Booking, RoomInfo } from "./data/rooms.ts";
import { atBangkok } from "./time.ts";

/** One booking as it falls on one Bangkok day, ready to list for the room-prep team. */
export interface PrepItem {
  id: string;
  roomId: string;
  /** Minutes since midnight on that day, rounded to whole minutes. */
  start: number;
  end: number;
  /** The booking began on an earlier day / runs on into a later day. */
  fromEarlier: boolean;
  intoLater: boolean;
  pending: boolean;
  purpose: string;
  applicant: string | null;
  attendees: number | null;
  equipment: string | null;
}

const DAY_MS = 24 * 60 * 60_000;

/** Every pending or approved booking that touches `ymd`, by start time, then by room order. */
export function itemsOn(bookings: Booking[], ymd: string, rooms: RoomInfo[] = []): PrepItem[] {
  const dayStart = atBangkok(ymd, 0).getTime();
  const order = new Map(rooms.map((r, i) => [r.id, i]));
  const out: PrepItem[] = [];
  for (const b of bookings) {
    if (b.status !== "pending" && b.status !== "approved") continue;
    const bs = new Date(b.start_time).getTime();
    const be = new Date(b.end_time).getTime();
    const s = Math.max(bs, dayStart);
    const e = Math.min(be, dayStart + DAY_MS);
    if (e <= s) continue;
    out.push({
      id: b.id,
      roomId: b.room_id,
      start: Math.round((s - dayStart) / 60_000),
      end: Math.round((e - dayStart) / 60_000),
      fromEarlier: bs < dayStart,
      intoLater: be > dayStart + DAY_MS,
      pending: b.status === "pending",
      purpose: b.purpose,
      applicant: b.applicant_name,
      attendees: b.attendee_count,
      equipment: b.equipment_needed,
    });
  }
  return out.sort((a, b) => a.start - b.start || (order.get(a.roomId) ?? 0) - (order.get(b.roomId) ?? 0) || a.end - b.end);
}

/**
 * What a teacher who does not prepare rooms may see: who booked which room when, and why. The head count and the
 * equipment list are for the prep team, so they are dropped on the server and never reach the browser.
 */
export const withoutPrepDetails = (b: Booking): Booking => ({ ...b, attendee_count: null, equipment_needed: null });
