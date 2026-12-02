import {
  AlertCircle,
  CalendarClock,
  Car,
  Check,
  Clock,
  DoorOpen,
  MessageSquare,
  Sparkles,
  Wrench,
  type LucideIcon,
} from "lucide-react";

import {
  HOME_APPROVAL_TONE,
  HOME_TICKET_TONE,
  type HomeRowKind,
  type HomeTone,
} from "@/lib/home-data";
import type { ApprovalStatus, TicketStatus } from "@/types/database";

export const TONE: Record<HomeTone, { icon: LucideIcon; className: string }> = {
  ok: { icon: Check, className: "text-emerald-800" },
  alert: { icon: AlertCircle, className: "text-red-700" },
  wait: { icon: Clock, className: "text-amber-800" },
  quiet: { icon: Clock, className: "text-muted-foreground" },
};

export const TICKET_TONE: Record<TicketStatus, HomeTone> = HOME_TICKET_TONE;
export const APPROVAL_TONE: Record<ApprovalStatus, HomeTone> = HOME_APPROVAL_TONE;

export const HOME_ROW_ICON: Record<HomeRowKind, LucideIcon> = {
  "mine-cleaning": Sparkles,
  repair: Wrench,
  booking: DoorOpen,
  vehicle: Car,
  cleaning: Sparkles,
  "control-follow-up": CalendarClock,
  "ticket-comments": MessageSquare,
};
