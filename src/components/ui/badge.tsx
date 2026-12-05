import type { ReactNode } from "react";
import { badgeLabel } from "@/lib/frontend/badge-poll-rules";
import { Icon } from "./icon";
import type { IconName } from "./icon-paths";

export type BadgeTone = "success" | "warning" | "danger" | "info" | "neutral";

export interface BadgeProps {
  readonly tone: BadgeTone;
  /** Bawaan true; nada neutral tidak pernah berikon. */
  readonly icon?: boolean;
  readonly children: ReactNode;
}

export interface CountBadgeProps {
  readonly count: number;
  readonly label?: string;
}

const LEGACY: Readonly<Record<BadgeTone, string>> = { success: "green", warning: "amber", danger: "red", info: "info", neutral: "neutral" };
const TONE_ICON: Readonly<Record<Exclude<BadgeTone, "neutral">, IconName>> = { success: "check-circle", warning: "alert", danger: "x-circle", info: "info" };

export function Badge({ tone, icon = true, children }: BadgeProps) {
  return <span className={`status ${LEGACY[tone]}`}>{icon && tone !== "neutral" && <Icon name={TONE_ICON[tone]} size={14} />}{children}</span>;
}

export function CountBadge({ count, label }: CountBadgeProps) {
  if (count <= 0) return null;
  return <b className="count-badge" aria-label={label}>{badgeLabel(count)}</b>;
}
