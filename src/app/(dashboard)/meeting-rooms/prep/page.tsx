import { LiveRefresh } from "@/components/meeting/live-refresh";
import { PrepSchedule, type PrepView, type PrintBy } from "@/components/meeting/prep-schedule";
import { LoadError } from "@/components/ui/state-card";
import { getMeetingWeek } from "@/lib/data/rooms";
import { guardExecutive, isRoomManager } from "@/lib/data/session";
import { withoutPrepDetails } from "@/lib/meeting-prep";
import { bangkokYmd, isYmd, mondayOf } from "@/lib/time";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "ตารางใช้ห้องประชุม | สำนักงานออนไลน์ โรงเรียนละหานทรายรัชดาภิเษก",
};

const VIEWS: PrepView[] = ["day", "week", "print"];

/**
 * Read-only: which room is used when, so the team that sets rooms up knows what to prepare. Everyone signed in may
 * look (executives never get here); the head count and equipment are only sent to those who prepare rooms.
 */
export default async function MeetingPrepPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; day?: string; by?: string }>;
}) {
  await guardExecutive();
  const sp = await searchParams;
  const today = bangkokYmd(new Date());
  const day = isYmd(sp.day) ? sp.day : today;
  const view: PrepView = VIEWS.includes(sp.view as PrepView) ? (sp.view as PrepView) : "day";
  const by: PrintBy = sp.by === "room" ? "room" : "day";
  const weekStart = mondayOf(day);

  const data = await getMeetingWeek(weekStart);
  if (data.failed)
    return (
      <>
        <h1 className="mb-6 font-display text-3xl font-semibold tracking-tight">ตารางใช้ห้องประชุม</h1>
        <LoadError what="ตารางห้องประชุม" retryHref="/meeting-rooms/prep" />
      </>
    );

  // Sample data (signed out, no Supabase) has nothing private in it.
  const showPrep = data.source === "mock" || isRoomManager(data.viewer?.role);
  const bookings = showPrep ? data.bookings : data.bookings.map(withoutPrepDetails);

  return (
    <>
      <LiveRefresh live={data.source === "supabase"} />
      <PrepSchedule
        rooms={data.rooms}
        bookings={bookings}
        view={view}
        by={by}
        day={day}
        today={today}
        weekStart={weekStart}
        showPrep={showPrep}
        sample={data.source === "mock"}
      />
    </>
  );
}
