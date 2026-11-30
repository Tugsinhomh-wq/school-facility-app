import type { VehicleKind } from "@/lib/vehicle";

/**
 * One colour per vehicle, so a trip is told from the others at a glance. Written out in full (Tailwind reads class names
 * as text). The colour only names the vehicle: whether a trip is booked or still waiting is the fill (solid or dashed).
 * None of these is red (an emergency) or orange (the booking button).
 */
export const VEHICLE_COLOR: Record<VehicleKind, { name: string; stripe: string; edge: string; solid: string; dashed: string; wash: string }> = {
  van: {
    name: "น้ำเงิน",
    stripe: "bg-sky-700",
    edge: "border-l-sky-700",
    solid: "border-sky-500 bg-sky-200 text-sky-950 hover:bg-sky-300",
    dashed: "border-dashed border-sky-600 bg-card text-sky-900 hover:bg-sky-50",
    wash: "bg-sky-100",
  },
  songthaew: {
    name: "เขียว",
    stripe: "bg-emerald-700",
    edge: "border-l-emerald-700",
    solid: "border-emerald-500 bg-emerald-200 text-emerald-950 hover:bg-emerald-300",
    dashed: "border-dashed border-emerald-600 bg-card text-emerald-900 hover:bg-emerald-50",
    wash: "bg-emerald-100",
  },
  pickup: {
    name: "ม่วง",
    stripe: "bg-violet-700",
    edge: "border-l-violet-700",
    solid: "border-violet-500 bg-violet-200 text-violet-950 hover:bg-violet-300",
    dashed: "border-dashed border-violet-600 bg-card text-violet-900 hover:bg-violet-50",
    wash: "bg-violet-100",
  },
};
