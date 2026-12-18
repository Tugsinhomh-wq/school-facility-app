"use client";

import { useLiveRefresh } from "@/components/meeting/use-meeting-live";

/** Re-renders a server page whenever a booking changes, so a schedule left open stays current. */
export function LiveRefresh({ live }: { live: boolean }) {
  useLiveRefresh(live);
  return null;
}
