"use client";
import { useEffect, useState, type ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { LinkButton } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { asIconName, type IconName } from "@/components/ui/icon-paths";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/state";
import { Stat } from "@/components/ui/stat";
import { api } from "@/lib/frontend/api";
import { number } from "@/lib/frontend/format";
import type { Envelope } from "@/lib/frontend/types";
import { useHub } from "../context";

/** Status muat satu kartu beranda; `idle` = kartu tidak punya sumber data (hak tidak ada). */
export type HomeLoad<T> =
  | { readonly status: "idle" }
  | { readonly status: "loading" }
  | { readonly status: "error"; readonly message: string }
  | { readonly status: "ready"; readonly data: T };

const UNREADABLE = "Data belum dapat dibaca. Coba muat ulang.";

/** Jumlah total dari respons daftar: `meta.total`, atau panjang data bila server tidak mengirim meta. */
export function countOf(response: Envelope): number {
  if (typeof response.meta?.total === "number") return response.meta.total;
  return Array.isArray(response.data) ? response.data.length : 0;
}

/** Hak akun untuk satu aksi: demo = semua; daftar hak kosong = semua (sama seperti `modulesFor`). */
export function useCan(): (action: string) => boolean {
  const { me, demo } = useHub();
  return (action) => demo || me.permissions.length === 0 || me.permissions.includes(action);
}

/**
 * Memuat satu endpoint untuk satu kartu: tiap kartu punya status & "Coba lagi" sendiri sehingga satu endpoint yang
 * gagal tidak merobohkan kartu lain. `parse` (modul-level, stabil) boleh melempar galat untuk bentuk asing. Mode demo
 * memakai `demoData` (modul-level) tanpa jaringan.
 */
export function useHomeLoad<T>(path: string | null, parse: (response: Envelope) => T, demoData?: () => T): { state: HomeLoad<T>; retry: () => void } {
  const { demo } = useHub();
  const [state, setState] = useState<HomeLoad<T>>({ status: path ? "loading" : "idle" });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    if (!path || (demo && !demoData)) { Promise.resolve().then(() => { if (active) setState({ status: "idle" }); }); return () => { active = false; }; }
    const request = demo && demoData ? Promise.resolve().then(demoData) : api(path).then(parse);
    request
      .then(data => { if (active) setState({ status: "ready", data }); })
      .catch((error: unknown) => { if (active) setState({ status: "error", message: error instanceof Error ? error.message : UNREADABLE }); });
    return () => { active = false; };
  }, [path, parse, demo, demoData, attempt]);
  const retry = () => { setState({ status: "loading" }); setAttempt(n => n + 1); };
  return { state, retry };
}

/** Isi kartu menurut status muat: skeleton, galat + "Coba lagi", atau isinya. */
export function LoadBody<T>({ state, retry, lines = 3, children }: { readonly state: HomeLoad<T>; readonly retry: () => void; readonly lines?: number; readonly children: (data: T) => ReactNode }) {
  if (state.status === "loading") return <Skeleton label="Memuat data" lines={lines} />;
  if (state.status === "error") return <ErrorState message={state.message} onRetry={retry} />;
  if (state.status === "idle") return null;
  return <>{children(state.data)}</>;
}

export interface HomeRowData { readonly key: string; readonly title: string; readonly note?: string; readonly count: number; readonly href: string; readonly icon: string }

/** Satu baris tugas: ikon konsep, judul + catatan, angka, dan tombol aksi tepat di sebelahnya. */
export function HomeRow({ item, action, primary }: { readonly item: HomeRowData; readonly action: string; readonly primary: boolean }) {
  return <li className="home-row">
    <span className="stat-icon"><Icon name={asIconName(item.icon)} size={20} /></span>
    <div className="home-row-text"><strong>{item.title}</strong>{item.note && <small>{item.note}</small>}</div>
    <b className="home-count">{number(item.count)}</b>
    <LinkButton href={item.href} variant={primary ? "primary" : "secondary"} size="sm" className="home-row-action">{action}</LinkButton>
  </li>;
}

export interface QueueCardProps {
  readonly title: string;
  readonly description?: string;
  readonly items: readonly HomeRowData[];
  readonly loads: readonly HomeLoad<unknown>[];
  readonly retry: () => void;
  readonly actionFor: (item: HomeRowData) => string;
  readonly emptyTitle: string;
  readonly className?: string;
}

/**
 * Kartu antrean ("Perlu ditindaklanjuti", "Perlu ditinjau"): baris bernilai 0 sudah dibuang pemanggil; baris pertama
 * = satu-satunya tombol primer; semua kosong = pesan "beres"; sumber yang gagal tampil sebagai galat dengan "Coba lagi".
 */
export function QueueCard({ title, description, items, loads, retry, actionFor, emptyTitle, className }: QueueCardProps) {
  const failed = loads.find(load => load.status === "error");
  const loading = loads.some(load => load.status === "loading");
  return <Card title={title} description={description} className={className}>
    {failed?.status === "error" && <ErrorState message={failed.message} onRetry={retry} />}
    {items.length > 0 && <ul className="home-list">{items.map((item, i) => <HomeRow key={item.key} item={item} action={actionFor(item)} primary={i === 0} />)}</ul>}
    {items.length === 0 && loading && <Skeleton label="Memuat data" lines={3} />}
    {items.length === 0 && !loading && !failed && <EmptyState size="panel" icon="check-circle" title={emptyTitle} />}
  </Card>;
}

/** Satu angka ringkas dari satu endpoint daftar (`meta.total`); galat hanya mengganti kartu angka ini. */
export function CountStat({ label, icon, path, demoCount, note }: { readonly label: string; readonly icon: IconName; readonly path: string; readonly demoCount?: () => number; readonly note?: string }) {
  const { state, retry } = useHomeLoad(path, countOf, demoCount);
  if (state.status === "error") return <div className="stat-card"><div><span>{label}</span></div><ErrorState message={state.message} onRetry={retry} /></div>;
  return <Stat label={label} icon={icon} value={state.status === "ready" ? number(state.data) : "—"} note={note} loading={state.status !== "ready"} />;
}
