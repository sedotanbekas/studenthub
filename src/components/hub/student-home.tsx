"use client";
import "@/styles/pages/student-home.css";
import { Icon } from "@/components/ui/icon";
import { IdentityStrip } from "@/components/ui/identity-strip";
import { ErrorState, Skeleton } from "@/components/ui/state";
import { display } from "@/lib/frontend/format";
import type { Row } from "@/lib/frontend/types";
import { monogram, resolveIdentity } from "@/lib/schools/identity-rules";
import { SponsorSlot } from "./ads/sponsor-slot";
import { useHub } from "./context";
import { HubLink as Link } from "./hub-link";
import { StudentTiles } from "./student/student-tiles";
import { TodayCard } from "./student/today-card";
import { useStudentHome } from "./student/use-student-home";

/**
 * Beranda siswa (spesifikasi 06-ui-ux §7.1): identitas sekolah + nama, kartu "Hari ini" dengan satu tombol utama,
 * 6 menu, satu slot mitra, dan 3 kabar terbaru. Sengaja sedikit elemen agar cepat dipahami di layar HP.
 */
function NewsCard({ news, error, onRetry }: { readonly news: Row[] | null; readonly error: string | null; readonly onRetry: () => void }) {
  return <section aria-labelledby="news-title"><div className="section-label"><h2 id="news-title">Kabar terbaru</h2><Link className="text-link" href="/hub/notifications">Lihat semua</Link></div>
    <div className="panel news-panel">{error ? <ErrorState size="inline" message={error} onRetry={onRetry} /> : news === null ? <Skeleton lines={2} label="Memuat kabar terbaru" /> : news.length === 0 ? <p className="empty-line"><Icon name="megaphone" size={22} />Belum ada kabar baru.</p>
      : <ul className="news-list">{news.map(n => <li key={String(n.id)}><Link href="/hub/notifications"><strong>{String(n.title ?? "Kabar sekolah")}</strong><small>{display(n.createdAt)}{n.readAt ? "" : " · Baru"}</small></Link></li>)}</ul>}</div>
  </section>;
}

export function StudentHome() {
  const { me } = useHub();
  const { className, today, headline, news, todayError, newsError, retry } = useStudentHome();
  const { school } = me;
  const identity = school ? school.identity ?? resolveIdentity(null, school.name) : null;
  return <div className="student-home">
    <header className="student-identity">
      {identity && <IdentityStrip size="sm" name={identity.shortName} logoUrl={school?.identity?.logoUrl ?? null} fallback={monogram(identity.displayName)} />}
      <h1>{me.user.name}</h1>
      <p>Siswa{className ? ` · ${className}` : ""}</p>
    </header>
    <TodayCard zone={school?.timezone ?? "WIB"} headline={headline} today={today} error={todayError} onRetry={retry} />
    <StudentTiles />
    <SponsorSlot />
    <NewsCard news={news} error={newsError} onRetry={retry} />
  </div>;
}
