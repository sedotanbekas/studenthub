"use client";
import { useEffect } from "react";
import { Icon } from "@/components/ui/icon";
import { asIconName } from "@/components/ui/icon-paths";
import { tabItems } from "@/lib/frontend/modules";
import type { Identity } from "@/lib/frontend/types";
import { HubLink } from "../hub-link";
import { setSlideTabs } from "../page-slide";

export interface TabBarProps { readonly me: Identity; readonly section: string; readonly menuOpen: boolean; readonly inert: boolean; readonly onMenu: () => void }

/** Tab bar bawah (≤760px): tab utama peran + tombol Menu (laci). */
export function TabBar({ me, section, menuOpen, inert, onMenu }: TabBarProps) {
  const role = me.user.role;
  // Tab disaring hak peran akses (RBAC); kunci string agar efek tidak berulang tiap render.
  const permissionKey = me.permissions.join(",");
  const tabs = tabItems(role, me.permissions);
  // Urutan tab menentukan arah geser antarhalaman utama (page-slide.ts).
  useEffect(() => { setSlideTabs(tabItems(role, permissionKey ? permissionKey.split(",") : []).map(t => t.href)); }, [role, permissionKey]);
  return <nav className="tab-bar" aria-label="Navigasi cepat" inert={inert}>
    {tabs.map(t => <HubLink tab key={t.key} href={t.href} className="tab-item" aria-current={section === t.key ? "page" : undefined}><Icon name={asIconName(t.icon)} size={22} /><span>{t.label}</span></HubLink>)}
    <button type="button" className="tab-item" aria-label="Menu, buka navigasi" aria-expanded={menuOpen} onClick={onMenu}><Icon name="menu" size={22} /><span>Menu</span></button>
  </nav>;
}
