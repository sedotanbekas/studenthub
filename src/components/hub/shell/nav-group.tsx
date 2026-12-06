"use client";
import { useId } from "react";
import { Badge, CountBadge } from "@/components/ui/badge";
import { Icon } from "@/components/ui/icon";
import { asIconName } from "@/components/ui/icon-paths";
import type { NavGroup } from "@/lib/frontend/nav-rules";
import { HubLink } from "../hub-link";

export interface NavGroupViewProps {
  readonly group: NavGroup;
  readonly currentKey: string;
  readonly open: boolean;
  /** Baris kedua label grup (mis. nama sekolah terpilih). */
  readonly subtitle?: string;
  readonly unread: number;
  readonly onToggle: () => void;
  readonly onNavigate: () => void;
}

function NavItems({ group, currentKey, unread, onNavigate }: Pick<NavGroupViewProps, "group" | "currentKey" | "unread" | "onNavigate">) {
  return <>{group.items.map(item => {
    const current = item.key === currentKey;
    return <HubLink tab key={item.key} href={item.href} className="nav-item" aria-current={current ? "page" : undefined} onClick={onNavigate}>
      <Icon name={asIconName(item.icon)} /><span>{item.label}</span>{item.key === "notifications" && <CountBadge count={unread} />}
    </HubLink>;
  })}</>;
}

/** Satu grup menu: label, atau tombol lipat (aria-expanded) untuk grup ▸. */
export function NavGroupView(props: NavGroupViewProps) {
  const { group, open, subtitle, onToggle } = props;
  const listId = useId();
  const labelId = `${listId}-label`;
  const subId = `${listId}-sub`;
  if (!group.label) return <NavItems {...props} />;
  if (!group.collapsible) {
    return <div className="nav-group"><span className="nav-label">{group.label}{group.readOnly && <Badge tone="neutral">Baca saja</Badge>}</span><NavItems {...props} /></div>;
  }
  return <div className="nav-group">
    <button type="button" className="nav-group-toggle" aria-expanded={open} aria-controls={listId} aria-labelledby={labelId} aria-describedby={subtitle ? subId : undefined} onClick={onToggle}>
      <span className="nav-label"><span id={labelId}>{group.label}</span>{subtitle && <small id={subId}>{subtitle}</small>}</span><Icon name="down" size={16} />
    </button>
    <div id={listId} className="nav-group-items" hidden={!open}><NavItems {...props} /></div>
  </div>;
}
