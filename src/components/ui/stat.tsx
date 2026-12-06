"use client";
import { HubLink } from "@/components/hub/hub-link";
import { Icon } from "./icon";
import type { IconName } from "./icon-paths";

export interface StatProps {
  readonly label: string;
  readonly value: string;
  readonly icon?: IconName;
  readonly note?: string;
  readonly href?: string;
  readonly loading?: boolean;
}

export function Stat({ label, value, icon, note, href, loading }: StatProps) {
  const body = <>
    <div><span>{label}</span>{icon && <span className="stat-icon"><Icon name={icon} size={20} /></span>}</div>
    <strong>{loading ? "—" : value}</strong>
    {note && <small>{note}</small>}
  </>;
  return href ? <HubLink href={href} className="stat-card is-link">{body}</HubLink> : <div className="stat-card">{body}</div>;
}
