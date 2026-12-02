import assert from "node:assert/strict";
import { test } from "node:test";

import {
  buildHomeAlerts,
  buildHomeItems,
  homeShortcuts,
  partitionHomeItems,
  type HomeData,
} from "./home-data.ts";
import type { UserRole } from "../types/database.ts";

function makeInput(overrides: Partial<HomeData> & { role?: UserRole | null } = {}): HomeData {
  const role = overrides.role === undefined ? "user" : overrides.role;
  return {
    base: overrides.base ?? {
      source: "supabase",
      viewer: role ? { name: "ครูทดสอบ", role } : null,
      pending: 0,
      emergencyOpen: 0,
    },
    repairs: overrides.repairs ?? { latest: null, newestPending: null },
    rooms: overrides.rooms ?? { pendingReservations: [], myReservations: [] },
    vehicles: overrides.vehicles ?? { pendingRequests: [], myTrips: [] },
    counts: overrides.counts ?? null,
    mine: overrides.mine ?? { rows: [] },
    followUp: overrides.followUp ?? null,
    unreadComments: overrides.unreadComments ?? 0,
  };
}

test("teacher advisor with unconfirmed room, pending room booking, and approved vehicle trip", () => {
  const data = makeInput({
    role: "user",
    mine: {
      rows: [{ id: "r1", name: "ม.3/1", state: "pending", days: [] }],
    },
    rooms: {
      pendingReservations: [],
      myReservations: [
        {
          id: "b1",
          purpose: "ประชุมสายชั้น",
          room_name: "ห้องโสตฯ",
          start_time: "2026-12-02T03:00:00Z",
          end_time: "2026-12-02T05:00:00Z",
          status: "pending",
        },
      ],
    },
    vehicles: {
      pendingRequests: [],
      myTrips: [
        {
          id: "v1",
          vehicle_name: "รถตู้",
          destination: "สนามกีฬาจังหวัด",
          start_time: "2026-12-03T01:00:00Z",
          end_time: "2026-12-03T09:00:00Z",
          status: "approved",
        },
      ],
    },
  });

  const items = buildHomeItems(data);
  const { actionItems, infoItems } = partitionHomeItems(items);

  assert.equal(actionItems.length, 1);
  assert.equal(actionItems[0].key, "mine-cleaning");
  assert.equal(actionItems[0].priority, "urgent");
  assert.equal(actionItems[0].todo, 1);

  assert.deepEqual(
    infoItems.map((i) => i.key),
    ["repair", "booking", "vehicle"],
  );
  assert.equal(infoItems[2].status?.label, "อนุมัติแล้ว");
  assert.match(infoItems[2].detail ?? "", /รถตู้ · สนามกีฬาจังหวัด/);
});

test("staff sees urgent emergency repair alert, cleaning progress, and overdue follow-up", () => {
  const data = makeInput({
    role: "staff",
    base: {
      source: "supabase",
      viewer: { name: "เจ้าหน้าที่", role: "staff" },
      pending: 4,
      emergencyOpen: 2,
    },
    repairs: {
      latest: null,
      newestPending: {
        id: "t1",
        title: "ท่อน้ำแตกอาคาร 2",
        urgency: "emergency",
        status: "pending",
        created_at: "2026-12-02T01:00:00Z",
      },
    },
    counts: { confirmed: 12, total: 36, off: false, outside: false },
    followUp: { overdue: 2, soon: 1, alert: 3 },
    unreadComments: 3,
  });

  const items = buildHomeItems(data);
  const { actionItems } = partitionHomeItems(items);
  const alerts = buildHomeAlerts({
    role: "staff",
    base: data.base,
    repairs: data.repairs,
    followUp: data.followUp,
  });

  assert.equal(alerts.length, 2);
  assert.equal(alerts[0].key, "emergency-repair");
  assert.equal(alerts[1].key, "overdue-control");

  assert.deepEqual(
    actionItems.map((i) => i.key),
    ["repair", "control-follow-up", "cleaning", "ticket-comments"],
  );
  const cleaning = actionItems.find((i) => i.key === "cleaning");
  assert.deepEqual(cleaning?.progress, { done: 12, total: 36 });
  assert.equal(cleaning?.todo, 24);
});

test("super_admin sees pending vehicle approvals with 8+ cap", () => {
  const pendingRequests = Array.from({ length: 8 }, (_, idx) => ({
    id: `vr-${idx}`,
    vehicle_name: "รถตู้",
    destination: `สถานที่ ${idx + 1}`,
    start_time: "2026-12-03T02:00:00Z",
    applicant_name: "ครูสมชาย",
  }));
  const data = makeInput({
    role: "super_admin",
    vehicles: { pendingRequests, myTrips: [] },
  });

  const items = buildHomeItems(data);
  const vehicle = items.find((i) => i.key === "vehicle");
  assert.equal(vehicle?.priority, "action");
  assert.equal(vehicle?.badgeText, "8+");
  assert.equal(vehicle?.todo, 8);
});

test("homeShortcuts respects role permissions for census, control, memos, and summary", () => {
  assert.deepEqual(
    homeShortcuts(null).map((s) => s.id),
    ["repair", "rooms", "vehicles", "cleaning"],
  );
  assert.deepEqual(
    homeShortcuts("user").map((s) => s.id),
    ["repair", "rooms", "vehicles", "cleaning", "census", "control"],
  );
  assert.deepEqual(
    homeShortcuts("cleaning_staff").map((s) => s.id),
    ["repair", "rooms", "vehicles", "cleaning", "census", "control"],
  );
  assert.deepEqual(
    homeShortcuts("staff").map((s) => s.id),
    ["repair", "rooms", "vehicles", "cleaning", "census", "control", "memos"],
  );
  assert.deepEqual(
    homeShortcuts("super_admin").map((s) => s.id),
    ["repair", "rooms", "vehicles", "cleaning", "census", "control", "memos", "summary"],
  );
});
