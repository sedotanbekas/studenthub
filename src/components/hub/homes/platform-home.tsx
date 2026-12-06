"use client";
import { Button, LinkButton } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { Stat } from "@/components/ui/stat";
import { demoHomeSpp, demoPlatformHome } from "@/lib/frontend/demo-homes";
import { number, rupiah } from "@/lib/frontend/format";
import { firstName, platformQueue } from "@/lib/frontend/home-rules";
import { pctText } from "@/lib/frontend/school-chart-rules";
import { useHub } from "../context";
import { openSchoolSwitcher } from "../shell/school-switcher";
import { countOf, CountStat, LoadBody, QueueCard, useCan, useHomeLoad, type HomeLoad } from "./home-parts";
import { parseSppHome, SPP_HOME_PATH } from "./home-spp";

const demoAds = (): number => demoPlatformHome().pendingAds;
const demoTopups = (): number => demoPlatformHome().pendingTopups;
const demoSponsors = (): number => demoPlatformHome().pendingSponsors;
const demoSchools = (): number => demoPlatformHome().schoolsActive;
const demoStudents = (): number => demoPlatformHome().studentsActive;
const demoSponsorsActive = (): number => demoPlatformHome().sponsorsActive;
const readyCount = (load: HomeLoad<number>): number | null => (load.status === "ready" ? load.data : null);
const longDate = () => new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date());

/** "Perlu ditinjau": iklan, top-up, dan sponsor yang menunggu; tombol "Tinjau" langsung ke halamannya. */
function ReviewQueue() {
  const can = useCan();
  const ads = useHomeLoad(can("ads.review") ? "/platform/ads?status=PENDING_REVIEW&limit=1" : null, countOf, demoAds);
  const topups = useHomeLoad(can("topup.review") ? "/platform/topups?status=PENDING&limit=1" : null, countOf, demoTopups);
  const sponsors = useHomeLoad(can("sponsor.admin") ? "/platform/sponsors?status=PENDING&limit=1" : null, countOf, demoSponsors);
  const items = platformQueue({ pendingAds: readyCount(ads.state), pendingTopups: readyCount(topups.state), pendingSponsors: readyCount(sponsors.state) });
  const retry = () => [ads, topups, sponsors].forEach(load => { if (load.state.status === "error") load.retry(); });
  if (!["ads.review", "topup.review", "sponsor.admin"].some(can)) return null;
  return <QueueCard title="Perlu ditinjau" items={items} loads={[ads.state, topups.state, sponsors.state]} retry={retry}
    actionFor={() => "Tinjau"} emptyTitle="Tidak ada yang menunggu tinjauan." />;
}

function PlatformStats() {
  const can = useCan();
  const stats = [
    can("schools.manage") && <CountStat key="schools" label="Sekolah aktif" icon="school" path="/platform/schools?isActive=true&limit=1" demoCount={demoSchools} />,
    can("users.manage") && <CountStat key="students" label="Siswa aktif" icon="users" path="/platform/users?role=STUDENT&isActive=true&limit=1" demoCount={demoStudents} />,
    can("sponsor.admin") && <CountStat key="sponsors" label="Sponsor aktif" icon="heart" path="/platform/sponsors?status=APPROVED&limit=1" demoCount={demoSponsorsActive} />,
  ].filter(Boolean);
  return stats.length === 0 ? null : <div className="stat-grid is-three">{stats}</div>;
}

/** "SPP 3 bulan terakhir": tiga angka dari Analitik SPP + tautan ke halamannya. */
function SppCard() {
  const { state, retry } = useHomeLoad(SPP_HOME_PATH, parseSppHome, demoHomeSpp);
  return <Card title="SPP 3 bulan terakhir" actions={<LinkButton href="/hub/spp-analytics" size="sm" iconEnd="arrow">Buka Analitik SPP</LinkButton>}>
    <LoadBody state={state} retry={retry} lines={2}>{spp => <div className="stat-grid is-three">
      <Stat label="Tingkat penagihan" icon="chart" value={pctText(spp.totals.collectionRate)} />
      <Stat label="Menunggak" icon="alert" value={rupiah(spp.totals.overdue.amount)} note={`${number(spp.totals.overdueStudents)} siswa`} />
      <Stat label="Lunas telat" icon="clock" value={number(spp.totals.late.count)} note="tagihan" />
    </div>}</LoadBody>
  </Card>;
}

/** Beranda super admin (06-ui-ux §7.3): tinjauan -> angka platform -> SPP -> aksi. */
export function PlatformHome() {
  const { me } = useHub();
  const can = useCan();
  return <div className="dashboard">
    <PageHeader title={`Selamat datang, ${firstName(me.user.name)}`} description={longDate()} />
    <ReviewQueue />
    <PlatformStats />
    {can("billing.read") && <SppCard />}
    <div className="home-actions">
      <Button variant="primary" icon="switch" onClick={openSchoolSwitcher}>Buka sekolah</Button>
      {can("schools.manage") && <LinkButton href="/hub/schools" icon="plus">Daftarkan sekolah</LinkButton>}
    </div>
  </div>;
}
