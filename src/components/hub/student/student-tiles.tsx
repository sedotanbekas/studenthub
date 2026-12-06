"use client";
import { Icon } from "@/components/ui/icon";
import type { IconName } from "@/components/ui/icon-paths";
import { HubLink } from "../hub-link";

/** 6 menu siswa (urutan & label persis spesifikasi 06-ui-ux §7.1). */
const TILES: readonly { readonly href: string; readonly icon: IconName; readonly title: string }[] = [
  { href: "/hub/my-attendance", icon: "check", title: "Kehadiran" },
  { href: "/hub/my-leave", icon: "clipboard", title: "Izin & sakit" },
  { href: "/hub/my-reports", icon: "report", title: "Rapor" },
  { href: "/hub/my-billing", icon: "receipt", title: "Tagihan" },
  { href: "/hub/my-calendar", icon: "calendar", title: "Kalender" },
  { href: "/hub/my-profile", icon: "user", title: "Profil" },
];

export function StudentTiles() {
  return <nav className="tile-grid" aria-label="Menu siswa">
    {TILES.map(t => <HubLink key={t.href} href={t.href} className="tile"><span className="tile-icon"><Icon name={t.icon} size={26} /></span><strong>{t.title}</strong></HubLink>)}
  </nav>;
}
