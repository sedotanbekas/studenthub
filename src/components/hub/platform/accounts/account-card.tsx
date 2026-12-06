"use client";
import { useState, type ReactNode } from "react";
import { accountBadge, canImpersonate, loginKindLabel, passwordSummary, shortDateTime, type AccountRow } from "@/lib/frontend/account-rules";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useHub } from "../../context";
import { CopyValue } from "./copy-value";
import { roleLabels } from "@/lib/frontend/modules";
import { AccessRoleDialog, ImpersonateDialog, LoginHistoryDialog, ResetPasswordDialog } from "./account-dialogs";

type OpenDialog = "reset" | "history" | "impersonate" | "role" | null;

function LoginLine({ account }: { account: AccountRow }) {
  const logins = account.logins ?? [];
  if (logins.length > 0) return <>{logins.map(login => <CopyValue key={login.kind} label={loginKindLabel(login.kind)} value={login.value} />)}</>;
  const reason = account.role === "STUDENT" ? `Belum bisa masuk: NISN ${account.student?.nisn ?? ""} belum aktif (siswa draf/nonaktif).` : "Belum ada ID login.";
  return <span className="muted">{reason}</span>;
}

function PasswordLine({ account }: { account: AccountRow }) {
  const summary = passwordSummary(account.password);
  return <div className={`password-state tone-${summary.tone}`}>
    <strong>{summary.title}</strong>
    {summary.plain && <CopyValue label="Kata sandi" value={summary.plain} />}
    {summary.detail && <small>{summary.detail}</small>}
  </div>;
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return <div className="account-fact"><dt>{label}</dt><dd>{children}</dd></div>;
}

/**
 * Satu akun di layar super admin: peran, ID login (bisa disalin), status kata sandi (bawaan siswa tampil apa
 * adanya), terakhir masuk, dan tindakan. `extraActions` = tombol tambahan dari halaman (mis. Masuk sebagai).
 */
export function AccountCard({ account, showSchool = false, onChanged, extraActions }: { account: AccountRow; showSchool?: boolean; onChanged: () => void; extraActions?: ReactNode }) {
  const { me } = useHub();
  const [open, setOpen] = useState<OpenDialog>(null);
  // Akun sendiri: ganti kata sandi lewat Keamanan akun (server menolak reset diri sendiri: USE_CHANGE_PASSWORD).
  const self = account.id === me.user.id;
  return <article className={`account-card${account.isActive ? "" : " inactive"}`}>
    <header className="account-head">
      <Avatar name={account.name} />
      <div><strong>{account.name}</strong><small>{accountBadge(account)}{showSchool && account.school ? ` · ${account.school.name}` : ""}</small></div>
      {!account.isActive && <Badge tone="danger">Nonaktif</Badge>}
    </header>
    <dl className="account-facts">
      <Fact label="ID login"><LoginLine account={account} /></Fact>
      <Fact label="Kata sandi"><PasswordLine account={account} /></Fact>
      <Fact label="Peran akses">{account.accessRole ? account.accessRole.name : <span className="muted">Bawaan · {roleLabels[account.role]}</span>}</Fact>
      <Fact label="Terakhir masuk">{account.lastLoginAt ? shortDateTime(account.lastLoginAt) : <span className="muted">Belum pernah</span>}</Fact>
    </dl>
    <div className="account-actions">
      {extraActions}
      {canImpersonate(account) && me.user.role === "SUPER_ADMIN" && <Button variant="primary" size="sm" icon="arrow" onClick={() => setOpen("impersonate")}>Masuk sebagai</Button>}
      <Button size="sm" onClick={() => setOpen("history")}>Riwayat masuk</Button>
      {!self && <Button size="sm" onClick={() => setOpen("reset")}>Reset sandi</Button>}
      {me.permissions.includes("roles.manage") && <Button size="sm" onClick={() => setOpen("role")}>Ubah peran</Button>}
    </div>
    {open === "reset" && <ResetPasswordDialog account={account} onClose={() => setOpen(null)} onDone={onChanged} />}
    {open === "history" && <LoginHistoryDialog account={account} onClose={() => setOpen(null)} />}
    {open === "impersonate" && <ImpersonateDialog account={account} onClose={() => setOpen(null)} />}
    {open === "role" && <AccessRoleDialog account={account} onClose={() => setOpen(null)} onDone={onChanged} />}
  </article>;
}
