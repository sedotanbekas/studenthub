"use client";
import "@/styles/pages/accounts.css";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/frontend/api";
import { operation } from "@/lib/frontend/catalog";
import { demoRows } from "@/lib/frontend/demo";
import { demoAccountCounts } from "@/lib/frontend/demo-accounts";
import { number } from "@/lib/frontend/format";
import type { Operation, Row } from "@/lib/frontend/types";
import { Badge } from "@/components/ui/badge";
import { Button, LinkButton } from "@/components/ui/button";
import { FilterChips } from "@/components/ui/filter-chips";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState, Skeleton } from "@/components/ui/state";
import { ActionDialog } from "../action-dialog";
import { useHub } from "../context";
import { HubLink } from "../hub-link";
import { Icon } from "../icon";
import { capturePage } from "../page-slide";
import { AccountList } from "./accounts/account-list";
import { errorText } from "./review-hooks";

/** Detail sekolah super admin (/hub/schools/<id>): ringkasan, tindakan sekolah, dan akun admin & siswa beserta kredensialnya. */
interface SchoolDetailDto {
  readonly id: string;
  readonly name: string;
  readonly npsn: string | null;
  readonly isActive: boolean;
  readonly province?: { readonly name: string } | null;
  readonly city?: { readonly name: string } | null;
  readonly counts: { readonly studentsByStatus: Readonly<Record<string, number>>; readonly adminCount: number };
}
type Tab = "admins" | "students";
type ActionState = { op: Operation; initial?: Row } | null;

function demoSchool(id: string): SchoolDetailDto | null {
  const row = (demoRows("/platform/schools") as Row[]).find(s => s.id === id);
  if (!row) return null;
  const counts = demoAccountCounts(id);
  return { id, name: String(row.name), npsn: (row.npsn as string | null) ?? null, isActive: row.isActive !== false, counts: { studentsByStatus: { ACTIVE: counts.students }, adminCount: counts.schoolAdmins } };
}

function useSchool(id: string, version: number): { school: SchoolDetailDto | null; error: string } {
  const { demo } = useHub();
  const [state, setState] = useState<{ school: SchoolDetailDto | null; error: string }>({ school: null, error: "" });
  useEffect(() => {
    let active = true;
    const load = demo ? Promise.resolve(demoSchool(id)) : api(`/platform/schools/${encodeURIComponent(id)}`).then(r => r.data as SchoolDetailDto);
    load.then(school => { if (active) setState(school ? { school, error: "" } : { school: null, error: "Sekolah tidak ditemukan." }); })
      .catch(e => { if (active) setState({ school: null, error: errorText(e, "Detail sekolah belum berhasil dimuat.") }); });
    return () => { active = false; };
  }, [id, demo, version]);
  return state;
}

const studentTotal = (school: SchoolDetailDto): number => Object.values(school.counts.studentsByStatus).reduce((sum, n) => sum + n, 0);

function SchoolHeading({ school, onAction }: { school: SchoolDetailDto; onAction: (action: ActionState) => void }) {
  const router = useRouter();
  const { setSchoolId } = useHub();
  const place = [school.city?.name, school.province?.name].filter(Boolean).join(", ");
  const toggle = operation(school.isActive ? "deactivatePlatformSchool" : "reactivatePlatformSchool");
  const manage = () => { setSchoolId(school.id); capturePage("forward"); router.push("/hub/students", { scroll: false }); };
  const description = <>{[school.npsn ? `NPSN ${school.npsn}` : "Belum ada NPSN", place].filter(Boolean).join(" · ")} <Badge tone={school.isActive ? "success" : "danger"}>{school.isActive ? "Aktif" : "Nonaktif"}</Badge></>;
  const actions = <>
    <Button variant="primary" iconEnd="arrow" onClick={manage}>Kelola data sekolah</Button>
    <Button onClick={() => onAction({ op: operation("updatePlatformSchool"), initial: school as unknown as Row })}>Ubah data sekolah</Button>
    {toggle && <Button onClick={() => onAction({ op: toggle, initial: { id: school.id, name: school.name } })}>{school.isActive ? "Nonaktifkan" : "Aktifkan kembali"}</Button>}
  </>;
  return <>
    <HubLink className="text-button back-link" href="/hub/schools"><Icon name="back" size={16} />Semua sekolah</HubLink>
    <PageHeader title={school.name} description={description} actions={actions} />
  </>;
}

function SchoolStats({ school }: { school: SchoolDetailDto }) {
  const byStatus = school.counts.studentsByStatus;
  const items: [string, number][] = [["Siswa aktif", byStatus.ACTIVE ?? 0], ["Siswa draf", byStatus.DRAFT ?? 0], ["Nonaktif, lulus, pindah", (byStatus.INACTIVE ?? 0) + (byStatus.GRADUATED ?? 0) + (byStatus.MOVED ?? 0)], ["Admin & guru", school.counts.adminCount]];
  return <div className="school-stats">{items.map(([label, value]) => <div key={label} className="school-stat"><strong>{number(value)}</strong><span>{label}</span></div>)}</div>;
}

function SchoolAccounts({ school, onAction, version }: { school: SchoolDetailDto; onAction: (action: ActionState) => void; version: number }) {
  const [tab, setTab] = useState<Tab>("admins");
  const options = [{ value: "admins" as const, label: `Admin & guru (${number(school.counts.adminCount)})` }, { value: "students" as const, label: `Siswa (${number(studentTotal(school))})` }];
  const base = `schoolId=${encodeURIComponent(school.id)}`;
  return <section className="panel school-accounts">
    <div className="school-accounts-top">
      <FilterChips options={options} value={tab} onChange={value => setTab(value as Tab)} label="Jenis akun" />
      {tab === "admins" && <Button size="sm" icon="plus" onClick={() => onAction({ op: operation("createPlatformUser"), initial: { role: "SCHOOL_ADMIN", schoolId: school.id } })}>Tambah admin</Button>}
    </div>
    {tab === "admins"
      ? <AccountList key={`a${version}`} query={`${base}&role=SCHOOL_ADMIN`} emptyText="Sekolah ini belum punya akun admin." />
      : <AccountList key={`s${version}`} searchable query={`${base}&role=STUDENT`} emptyText="Sekolah ini belum punya akun siswa." />}
  </section>;
}

export function SchoolDetail({ id }: { id: string }) {
  const [version, setVersion] = useState(0);
  const [action, setAction] = useState<ActionState>(null);
  const { school, error } = useSchool(id, version);
  if (!school) {
    return <div className="workspace-page">{error
      ? <EmptyState icon="school" title={error} action={<LinkButton variant="primary" href="/hub/schools">Kembali ke daftar sekolah</LinkButton>} />
      : <Skeleton label="Memuat detail sekolah" block lines={3} />}</div>;
  }
  return <div className="workspace-page school-detail">
    <SchoolHeading school={school} onAction={setAction} />
    <SchoolStats school={school} />
    <SchoolAccounts school={school} onAction={setAction} version={version} />
    {action && <ActionDialog key={action.op.id} op={action.op} initial={action.initial} onClose={() => setAction(null)} onDone={() => setVersion(v => v + 1)} />}
  </div>;
}
