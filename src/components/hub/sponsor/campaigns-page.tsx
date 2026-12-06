"use client";
import "@/styles/pages/campaigns.css";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { FilterChips } from "@/components/ui/filter-chips";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/state";
import type { AdDto } from "@/lib/frontend/ad-types";
import { bannerSrc } from "@/lib/frontend/ad-media";
import { CAMPAIGN_FILTERS, filterCounts, matchesFilter, type CampaignFilter } from "@/lib/frontend/campaign-rules";
import { wibToday } from "@/lib/frontend/demo-ads";
import type { Module } from "@/lib/frontend/types";
import { useHub } from "../context";
import { afterPageSlide } from "../page-slide";
import { CampaignCard } from "./campaign-card";
import { useCampaignData, type CampaignData } from "./campaign-data";
import { CampaignDetail } from "./campaign-detail";
import { CampaignEditor } from "./campaign-editor";

/**
 * "Kampanye" (sponsor): daftar kampanye berfilter, detail dengan pratinjau penempatan & aksi yang
 * sah, serta editor dengan pratinjau langsung. `?baru=1` membuka editor saat halaman dibuka.
 */
type Editing = { readonly ad: AdDto | null } | null;

/** Banner lokal (object URL) dari mode demo, selain itu salinan publik/pratinjau privat. */
export type BannerResolver = (ad: Pick<AdDto, "imageUrl" | "imageFileId">) => string;

function useOpenFromQuery(enabled: boolean, open: () => void) {
  useEffect(() => {
    if (!enabled || new URLSearchParams(window.location.search).get("baru") !== "1") return;
    window.history.replaceState(null, "", window.location.pathname);
    // Editor dibuka setelah halaman selesai bergeser masuk agar dialog tidak ikut tercampur transisi.
    return afterPageSlide(open);
  }, [enabled, open]);
}

export function CampaignsPage({ module }: { module: Module }) {
  const { me } = useHub();
  const { state, reload, updateAds, loadMore } = useCampaignData();
  const [editing, setEditing] = useState<Editing>(null);
  const [localBanners, setLocalBanners] = useState<Readonly<Record<string, string>>>({});
  const data = state.kind === "ready" ? state.data : null;
  const readOnly = data?.sponsorStatus === "SUSPENDED";
  const openCreate = useCallback(() => setEditing({ ad: null }), []);
  useOpenFromQuery(data !== null && !readOnly, openCreate);
  const srcOf: BannerResolver = ad => localBanners[ad.imageFileId] ?? bannerSrc(ad);
  const upsert = (ad: AdDto) => updateAds(ads => (ads.some(a => a.id === ad.id) ? ads.map(a => (a.id === ad.id ? ad : a)) : [ad, ...ads]));
  return <div className="workspace-page campaigns-page">
    <PageHeader title={module.title} description={module.description}
      actions={<Button variant="primary" icon="plus" disabled={!data || readOnly} onClick={openCreate}>Buat kampanye</Button>} />
    {data?.sponsorStatus === "PENDING" && <p className="info-message" role="note">Akun sponsor Anda masih diverifikasi admin. Anda sudah bisa menyiapkan draf kampanye; pengajuan tinjauan dibuka setelah akun disetujui.</p>}
    {readOnly && <p className="warning-message" role="note">Akun sponsor sedang ditangguhkan. Kampanye tidak tayang dan hanya bisa dilihat.</p>}
    {state.kind === "loading" ? <ListSkeleton />
      : state.kind === "error" ? <ErrorState size="page" message={state.message} onRetry={reload} />
      : <CampaignBoard data={state.data} srcOf={srcOf} onEdit={ad => setEditing({ ad })} onUpsert={upsert} onRemove={id => updateAds(ads => ads.filter(a => a.id !== id))} onCreate={openCreate} readOnly={readOnly} />}
    {loadMore.available && <div className="campaign-more">
      {loadMore.error && <ErrorState message={loadMore.error} />}
      <Button busy={loadMore.busy} busyLabel="Memuat…" onClick={() => void loadMore.load()}>Muat lebih banyak</Button>
    </div>}
    {editing && data && <CampaignEditor ad={editing.ad} data={data} sponsorName={me.sponsor?.companyName ?? me.user.name} srcOf={srcOf}
      onLocalBanner={(fileId, url) => setLocalBanners(prev => ({ ...prev, [fileId]: url }))}
      onUpsert={upsert} onClose={() => setEditing(null)} />}
  </div>;
}

function ListSkeleton() {
  return <div className="campaign-grid" role="status" aria-label="Memuat kampanye">
    {[0, 1, 2].map(i => <div key={i} className="campaign-skeleton"><Skeleton block lines={2} /></div>)}
  </div>;
}

interface BoardProps {
  readonly data: CampaignData;
  readonly srcOf: BannerResolver;
  readonly readOnly: boolean;
  readonly onEdit: (ad: AdDto) => void;
  readonly onUpsert: (ad: AdDto) => void;
  readonly onRemove: (id: string) => void;
  readonly onCreate: () => void;
}

function CampaignBoard({ data, srcOf, readOnly, onEdit, onUpsert, onRemove, onCreate }: BoardProps) {
  const { me } = useHub();
  const [filter, setFilter] = useState<CampaignFilter>("ALL");
  const [openId, setOpenId] = useState<string | null>(null);
  const today = wibToday();
  const sponsorName = me.sponsor?.companyName ?? me.user.name;
  const shown = data.ads.filter(ad => matchesFilter(ad, filter));
  const open = openId ? data.ads.find(ad => ad.id === openId) ?? null : null;
  if (data.ads.length === 0) return <EmptyCampaigns readOnly={readOnly} onCreate={onCreate} />;
  return <>
    <FilterChips label="Saring kampanye menurut status" options={chipOptions(filterCounts(data.ads), filter)} value={filter} onChange={value => setFilter(value as CampaignFilter)} />
    {shown.length === 0
      ? <EmptyState icon="search" title="Tidak ada data yang cocok." text="Belum ada kampanye dengan status ini." action={<Button onClick={() => setFilter("ALL")}>Hapus filter</Button>} />
      : <ul className="campaign-grid" aria-label="Daftar kampanye">{shown.map(ad => <CampaignCard key={ad.id} ad={ad} src={srcOf(ad)} sponsorName={sponsorName} performance={data.performance[ad.id]} today={today} onOpen={() => setOpenId(ad.id)} />)}</ul>}
    {open && <CampaignDetail ad={open} src={srcOf(open)} sponsorName={sponsorName} sponsorStatus={data.sponsorStatus}
      onClose={() => setOpenId(null)} onEdit={() => { setOpenId(null); onEdit(open); }} onChanged={onUpsert} onRemoved={() => { setOpenId(null); onRemove(open.id); }} />}
  </>;
}

/** Chip filter status; jumlah ikut dalam label ("Tayang (2)"). Status kosong disembunyikan, kecuali "Semua" dan yang sedang dipilih. */
function chipOptions(counts: Record<CampaignFilter, number>, selected: CampaignFilter) {
  return CAMPAIGN_FILTERS.filter(f => f.value === "ALL" || f.value === selected || counts[f.value] > 0).map(f => ({ value: f.value, label: `${f.label} (${counts[f.value]})` }));
}

function EmptyCampaigns({ readOnly, onCreate }: { readOnly: boolean; onCreate: () => void }) {
  return <div className="panel">
    <EmptyState icon="megaphone" title="Belum ada kampanye"
      text="Kampanye tampil sebagai satu kartu kecil berlabel “Sponsor” di beranda siswa: tenang, tidak mengganggu, dan dibayar hanya saat diklik."
      action={!readOnly ? <Button variant="primary" icon="plus" onClick={onCreate}>Buat kampanye pertama</Button> : undefined} />
  </div>;
}
