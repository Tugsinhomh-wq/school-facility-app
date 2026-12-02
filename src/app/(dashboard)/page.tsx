import { HomeHeader } from "@/components/dashboard/home-header";
import { ModuleShortcuts } from "@/components/dashboard/module-shortcuts";
import { OfficerPulse } from "@/components/dashboard/officer-pulse";
import { CleaningDesk, WorkQueuePanel } from "@/components/dashboard/teacher-desk";
import { UrgentBanner } from "@/components/dashboard/urgent-banner";
import { LoadError } from "@/components/ui/state-card";
import { followUpCounts } from "@/lib/control/follow-up";
import { getTodayCounts } from "@/lib/data/cleaning-officer";
import { getMyToday } from "@/lib/data/cleaning-teacher";
import { listFollowUp } from "@/lib/data/control";
import { getDashboardBase, getRepairsData, getRoomsData } from "@/lib/data/dashboard";
import { getSession, guardExecutive, isStaffRole } from "@/lib/data/session";
import { getUnreadTicketIds } from "@/lib/data/ticket-comments";
import { getHomeVehicles } from "@/lib/data/vehicles";
import { buildHomeAlerts, buildHomeItems, homeShortcuts } from "@/lib/home-data";
import { bangkokYmd } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  await guardExecutive();
  const [base, repairs, rooms, vehicles, counts, mine, followUp] = await Promise.all([
    getDashboardBase(),
    getRepairsData(),
    getRoomsData(),
    getHomeVehicles(),
    getTodayCounts(),
    getMyToday(),
    listFollowUp(),
  ]);
  const { viewer } = base;
  const session = isStaffRole(viewer?.role) ? await getSession() : null;
  const unreadComments = session ? (await getUnreadTicketIds(session.supabase)).size : 0;
  const today = bangkokYmd(new Date());
  const failed = base.failed || repairs.failed || rooms.failed;
  const followUpSummary = followUp.failed ? null : followUpCounts(followUp.items);

  const items = failed
    ? []
    : buildHomeItems({
        base,
        repairs,
        rooms,
        vehicles,
        counts,
        mine,
        followUp: followUpSummary,
        unreadComments,
      });
  const todo = items.reduce((sum, r) => sum + r.todo, 0);
  const alerts = failed
    ? []
    : buildHomeAlerts({
        role: viewer?.role ?? null,
        base,
        repairs,
        followUp: followUpSummary,
      });
  // An advisor gets their own desk (one-tap confirmation + week cells); the same job is left out of the queue list.
  const advised = !failed && !mine.failed && mine.rows.length > 0 ? mine : null;
  const listItems = advised ? items.filter((r) => r.key !== "mine-cleaning") : items;
  const shortcuts = homeShortcuts(viewer?.role ?? null);

  return (
    <div className="space-y-6">
      <HomeHeader today={today} viewer={viewer} todo={todo} failed={Boolean(failed)} />

      {failed ? (
        <LoadError what="งานของวันนี้" retryHref="/" />
      ) : (
        <div className="space-y-6">
          <UrgentBanner alerts={alerts} />

          <OfficerPulse
            role={viewer?.role ?? null}
            base={base}
            rooms={rooms}
            vehicles={vehicles}
            counts={counts}
          />

          {advised ? (
            <>
              <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
                <div className="space-y-6">
                  {advised.rows.map((room) => (
                    <CleaningDesk
                      key={room.id}
                      room={room}
                      today={today}
                      outside={advised.outside === true}
                    />
                  ))}
                </div>
                <WorkQueuePanel
                  items={listItems}
                  title={viewer && isStaffRole(viewer.role) ? "งานค้างและสถานะวันนี้" : "งานและสถานะของฉัน"}
                  sample={!viewer}
                />
              </div>
              <ModuleShortcuts shortcuts={shortcuts} layout="grid" />
            </>
          ) : (
            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
              <WorkQueuePanel
                items={listItems}
                title={viewer && isStaffRole(viewer.role) ? "งานค้างและสถานะวันนี้" : "งานและสถานะของฉัน"}
                sample={!viewer}
              />
              <ModuleShortcuts shortcuts={shortcuts} layout="rail" />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
