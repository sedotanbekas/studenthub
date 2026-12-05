"use client";
import { Avatar } from "@/components/ui/avatar";
import { Icon } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import type { AppEnv } from "@/lib/frontend/app-env";
import { badgeLabel } from "@/lib/frontend/badge-poll-rules";
import type { Identity } from "@/lib/frontend/types";
import { BrandMark } from "../branding";
import { EnvBadge } from "../env-switch";
import { HubLink } from "../hub-link";
import { useBack } from "./use-back";

export interface TopbarProps {
  readonly title: string;
  /** Halaman beranda (tanpa tombol Kembali). */
  readonly home: boolean;
  readonly unread: number;
  readonly me: Identity;
  readonly env: AppEnv | null;
  readonly onMenu: () => void;
  readonly onSearch: () => void;
}

/** Topbar menempel atas: navigasi (laci/kembali), judul modul, Cari menu, notifikasi, akun. */
export function Topbar({ title, home, unread, me, env, onMenu, onSearch }: TopbarProps) {
  const back = useBack();
  const unreadLabel = unread > 0 ? `Notifikasi, ${badgeLabel(unread)} belum dibaca` : "Notifikasi";
  return <header className="topbar">
    <IconButton className="mobile-menu" label="Buka navigasi" icon="menu" onClick={onMenu} />
    {home ? <span className="topbar-mark"><BrandMark /></span> : <IconButton className="back-button" label="Kembali" icon="back" onClick={back} />}
    {/* key: judul baru = elemen baru, sehingga animasi masuknya (shell/transitions.css) selalu berjalan. */}
    <strong key={title} className="topbar-title">{title}</strong>
    <div className="topbar-tools">
      <IconButton label="Cari menu" icon="search" onClick={onSearch} />
      <EnvBadge env={env} />
      <HubLink className="icon-button notification-button" href="/hub/notifications" aria-label={unreadLabel} title="Notifikasi"><Icon name="bell" size={20} />{unread > 0 && <i className="badge-dot" aria-hidden="true" />}</HubLink>
      <HubLink className="topbar-account" href="/hub/security" aria-label="Keamanan akun" title="Keamanan akun"><Avatar name={me.user.name} size="sm" /></HubLink>
    </div>
  </header>;
}
