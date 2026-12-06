"use client";
import { useEffect, useRef } from "react";
import { Avatar } from "@/components/ui/avatar";
import { IdentityStrip } from "@/components/ui/identity-strip";
import { Icon } from "@/components/ui/icon";
import { ProviderCredit } from "@/components/ui/provider-credit";
import type { AppEnv } from "@/lib/frontend/app-env";
import { isGroupOpen, type NavGroup } from "@/lib/frontend/nav-rules";
import { roleLabels } from "@/lib/frontend/modules";
import type { Identity } from "@/lib/frontend/types";
import { monogram, resolveIdentity } from "@/lib/schools/identity-rules";
import { Brand } from "../branding";
import { EnvSwitch } from "../env-switch";
import { HubLink } from "../hub-link";
import { MenuInstallButton } from "../install";
import { ContrastSwitch } from "./contrast-switch";
import { NavGroupView } from "./nav-group";
import { useNavGroupState } from "./nav-state";
import { SchoolSwitcherButton, openSchoolSwitcher } from "./school-switcher";
import type { SchoolRef } from "./school-ref";

export interface SidebarProps {
  readonly me: Identity;
  readonly env: AppEnv | null;
  readonly groups: readonly NavGroup[];
  /** Kunci modul aktif ("dashboard" = Beranda). */
  readonly currentKey: string;
  readonly unread: number;
  readonly open: boolean;
  readonly demo: boolean;
  readonly school: SchoolRef | null;
  readonly onNavigate: () => void;
  /** Pemicu dialog (Cari menu, Pilih sekolah): tutup laci dan kembalikan fokus ke tombol pembuka sebelum dialog terbuka. */
  readonly onOverlay: (action: () => void) => void;
  readonly onSearch: () => void;
  readonly onLogout: () => Promise<void>;
}

const SCHOOL_ROLES: readonly string[] = ["SCHOOL_ADMIN", "STUDENT"];

/** Kepala: sekolah (admin, siswa) sebagai strip identitas; peran lain Brand + keterangan. */
function SidebarHead({ me, onNavigate }: Pick<SidebarProps, "me" | "onNavigate">) {
  const { role } = me.user;
  const { school } = me;
  if (school && SCHOOL_ROLES.includes(role)) {
    const identity = school.identity ?? resolveIdentity(null, school.name);
    return <HubLink tab href="/hub" className="sidebar-head" onClick={onNavigate}>
      <IdentityStrip name={identity.shortName} logoUrl={school.identity?.logoUrl ?? null} fallback={monogram(identity.displayName)} caption={roleLabels[role]} />
    </HubLink>;
  }
  const caption = me.sponsor?.companyName ?? (me.region ? (me.region.cityName ?? me.region.provinceName) : null) ?? roleLabels[role];
  return <HubLink tab href="/hub" className="sidebar-head" onClick={onNavigate}><Brand /><small className="sidebar-caption">{caption}</small></HubLink>;
}

function schoolSubtitle(group: NavGroup, school: SchoolRef | null, demo: boolean): string | undefined {
  if (group.id !== "sekolah-terpilih" || !group.collapsible) return undefined;
  if (school) return school.name || "Sekolah dipilih";
  return demo ? "Mode demo" : "Pilih sekolah dulu";
}

/** Sidebar (≥961px menempel kiri; ≤960px laci): kepala, pengalih sekolah, Cari menu, menu bergrup, kaki akun. */
export function Sidebar({ me, env, groups, currentKey, unread, open, demo, school, onNavigate, onOverlay, onSearch, onLogout }: SidebarProps) {
  const aside = useRef<HTMLElement>(null);
  const { stored, setOpen } = useNavGroupState();
  const { role } = me.user;
  // Laci HP dibuka: fokus ke tautan pertama agar keyboard/pembaca layar langsung berada di dalam laci.
  useEffect(() => { if (open) aside.current?.querySelector<HTMLElement>(".nav-item")?.focus(); }, [open]);
  return <aside ref={aside} className={`sidebar ${open ? "open" : ""}`}>
    <SidebarHead me={me} onNavigate={onNavigate} />
    {(role === "SUPER_ADMIN" || role === "REGION_ADMIN") && <SchoolSwitcherButton school={school} onOpen={() => onOverlay(openSchoolSwitcher)} />}
    <button type="button" className="menu-search-trigger" onClick={() => onOverlay(onSearch)}><Icon name="search" size={18} /><span>Cari menu</span><kbd>Ctrl K</kbd></button>
    <nav aria-label="Navigasi utama">{groups.map(group => {
      const groupOpen = isGroupOpen(group, currentKey, stored);
      return <NavGroupView key={group.id} group={group} currentKey={currentKey} open={groupOpen} subtitle={schoolSubtitle(group, school, demo)} unread={unread}
        onToggle={() => setOpen(group.id, !groupOpen)} onNavigate={onNavigate} />;
    })}</nav>
    <div className="sidebar-foot">
      <EnvSwitch env={env} role={role} />
      <MenuInstallButton />
      <ContrastSwitch />
      {SCHOOL_ROLES.includes(role) && <ProviderCredit />}
      <button type="button" className="account-button" onClick={() => void onLogout()}><Avatar name={me.user.name} /><span><strong>{me.user.name}</strong><small>Keluar dari akun</small></span><Icon name="logout" size={18} /></button>
    </div>
  </aside>;
}
