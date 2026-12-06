"use client";
import type { SponsorBalanceDto, SponsorDto } from "@/lib/frontend/ad-types";
import { number, rupiah } from "@/lib/frontend/format";
import { accountNotice, balanceAlert, runwayLabel } from "@/lib/frontend/sponsor-insights-rules";
import { LinkButton } from "@/components/ui/button";
import { Icon } from "../icon";

/** Pemberitahuan status akun sponsor (sedang ditinjau / ditangguhkan); akun aktif -> tidak tampil. */
export function AccountNoticeBanner({ profile }: { profile: SponsorDto | null }) {
  const notice = profile ? accountNotice(profile.status, profile.statusReason) : null;
  if (!notice) return null;
  return <div className={notice.tone === "info" ? "info-message account-notice" : "warning-message account-notice"} role="status">
    <Icon name={notice.tone === "info" ? "history" : "shield"} size={20} />
    <span><strong>{notice.title}</strong> — {notice.text}</span>
  </div>;
}

const ALERT_TEXT = { empty: "Saldo habis — iklan berhenti tayang sampai saldo diisi.", low: "Saldo mulai menipis — isi ulang agar kampanye tetap tayang." } as const;

/**
 * Kartu saldo: saldo, perkiraan sisa klik, pesan saldo menipis TEPAT di sebelah tombol utama "Isi saldo",
 * serta catatan halus (top-up menunggu verifikasi, perkiraan umur saldo) dan aksi kedua "Buat kampanye".
 */
export function BalanceHero({ balance, weekSpend }: { balance: SponsorBalanceDto | null; weekSpend: number | null }) {
  const alert = balance ? balanceAlert(balance) : null;
  return <section className="brand-hero" aria-labelledby="brand-hero-title">
    <div className="hero-main">
      <h2 id="brand-hero-title" className="hero-kicker"><Icon name="wallet" size={16} />Saldo iklan</h2>
      {balance
        ? <><strong className="hero-value">{rupiah(balance.balance)}</strong><p className="hero-sub">± {number(balance.estimatedClicksRemaining)} klik lagi · {rupiah(balance.defaultCpcAmount)} per klik</p></>
        : <><span className="hero-skeleton wide" aria-hidden="true" /><span className="hero-skeleton" aria-hidden="true" /><span className="sr-only">Memuat saldo…</span></>}
    </div>
    <div className="hero-actions">
      <div className="hero-cta">
        {alert && <p className="hero-note alert" role="note"><Icon name="bell" size={16} />{ALERT_TEXT[alert]}</p>}
        <LinkButton href="/hub/balance" variant="primary" icon="plus">Isi saldo</LinkButton>
      </div>
      <LinkButton href="/hub/campaigns?baru=1" icon="megaphone">Buat kampanye</LinkButton>
    </div>
    {balance && <HeroNotes balance={balance} weekSpend={weekSpend} />}
  </section>;
}

function HeroNotes({ balance, weekSpend }: { balance: SponsorBalanceDto; weekSpend: number | null }) {
  const runway = weekSpend === null ? null : runwayLabel(balance.balance, weekSpend, 7);
  if (!balance.pendingTopUps && !runway) return null;
  return <ul className="hero-notes">
    {balance.pendingTopUps > 0 && <li className="hero-note"><Icon name="history" size={16} />{number(balance.pendingTopUps)} top-up menunggu verifikasi</li>}
    {runway && <li className="hero-note"><Icon name="calendar" size={16} />{runway}</li>}
  </ul>;
}
