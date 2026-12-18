import test from "node:test";
import assert from "node:assert/strict";

import type { Booking, RoomInfo } from "./data/rooms.ts";
import { itemsOn, withoutPrepDetails } from "./meeting-prep.ts";

const room = (id: string): RoomInfo => ({ id, room_number: id, name: id, building_name: "", capacity: null, requires_approval: false, equipment: [] });
const rooms = [room("r1"), room("r2")];
const booking = (id: string, roomId: string, start: string, end: string, status: Booking["status"] = "approved"): Booking => ({
  id,
  room_id: roomId,
  applicant_id: "u",
  applicant_name: "ครูเอ",
  purpose: `งาน ${id}`,
  attendee_count: 30,
  equipment_needed: "ไมโครโฟน, โปรเจกเตอร์",
  start_time: start,
  end_time: end,
  status,
});

test("a day's bookings come in time order, then in room order", () => {
  const items = itemsOn(
    [
      booking("late", "r1", "2026-12-21T13:00:00+07:00", "2026-12-21T15:00:00+07:00"),
      booking("b", "r2", "2026-12-21T09:00:00+07:00", "2026-12-21T10:00:00+07:00"),
      booking("a", "r1", "2026-12-21T09:00:00+07:00", "2026-12-21T11:00:00+07:00"),
      booking("other-day", "r1", "2026-12-22T09:00:00+07:00", "2026-12-22T10:00:00+07:00"),
    ],
    "2026-12-21",
    rooms,
  );
  assert.deepEqual(items.map((i) => i.id), ["a", "b", "late"]);
  assert.equal(items[0].start, 9 * 60);
  assert.equal(items[0].end, 11 * 60);
});

test("pending bookings are listed and marked; rejected and sent-back ones are not", () => {
  const items = itemsOn(
    [
      booking("p", "r1", "2026-12-21T09:00:00+07:00", "2026-12-21T10:00:00+07:00", "pending"),
      booking("x", "r1", "2026-12-21T10:00:00+07:00", "2026-12-21T11:00:00+07:00", "rejected"),
      booking("c", "r1", "2026-12-21T11:00:00+07:00", "2026-12-21T12:00:00+07:00", "revision_requested"),
    ],
    "2026-12-21",
    rooms,
  );
  assert.deepEqual(items.map((i) => [i.id, i.pending]), [["p", true]]);
});

test("a booking over midnight shows on both days, cut to each day", () => {
  const b = booking("n", "r1", "2026-12-21T18:00:00+07:00", "2026-12-22T02:00:00+07:00");
  const [first] = itemsOn([b], "2026-12-21");
  const [second] = itemsOn([b], "2026-12-22");
  assert.deepEqual([first.start, first.end, first.fromEarlier, first.intoLater], [18 * 60, 24 * 60, false, true]);
  assert.deepEqual([second.start, second.end, second.fromEarlier, second.intoLater], [0, 2 * 60, true, false]);
});

test("times are whole minutes", () => {
  const [i] = itemsOn([booking("s", "r1", "2026-12-21T10:07:30+07:00", "2026-12-21T11:00:00+07:00")], "2026-12-21");
  assert.equal(i.start, 10 * 60 + 8);
});

test("teachers outside the prep team get no head count or equipment", () => {
  const b = withoutPrepDetails(booking("t", "r1", "2026-12-21T09:00:00+07:00", "2026-12-21T10:00:00+07:00"));
  assert.equal(b.attendee_count, null);
  assert.equal(b.equipment_needed, null);
  assert.equal(b.purpose, "งาน t");
  assert.equal(b.applicant_name, "ครูเอ");
});
