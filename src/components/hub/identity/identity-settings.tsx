"use client";
import "@/styles/pages/identity.css";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/state";
import { useHub } from "../context";
import { IdentityForm } from "./identity-form";
import { UnsavedDialog, useUnsavedGuard } from "./identity-guard";
import { IdentityPreview } from "./identity-preview";
import { useIdentityEditor, type IdentityEditor } from "./use-identity-editor";

const DESCRIPTION = "Atur nama, logo, warna, bentuk, dan huruf yang dilihat semua admin dan siswa sekolah ini.";
const OPEN_SWITCHER = "studenthub:open-school-switcher";

/** "Lainnya": kembalikan semua tampilan ke bawaan studenthub.id (perlu persetujuan eksplisit). */
function ResetDefaults({ editor }: { readonly editor: IdentityEditor }) {
  const [confirmed, setConfirmed] = useState(false);
  return <details className="identity-more">
    <summary>Lainnya</summary>
    <div className="identity-more-body">
      <p>Mengembalikan warna, nama, tagline, bentuk, kepadatan, dan huruf ke bawaan studenthub.id. Logo tidak ikut dihapus.</p>
      <Checkbox label="Saya memahami tampilan sekolah kembali ke bawaan studenthub.id." checked={confirmed} disabled={!editor.canEdit || editor.busy} onChange={e => setConfirmed(e.target.checked)} />
      <Button variant="danger-outline" icon="refresh" disabled={!confirmed || !editor.canEdit || editor.busy} onClick={() => void editor.resetDefaults().then(() => setConfirmed(false))}>Kembalikan bawaan</Button>
    </div>
  </details>;
}

function ActionBar({ editor }: { readonly editor: IdentityEditor }) {
  return <div className="identity-actions">
    <ResetDefaults editor={editor} />
    <div className="identity-actions-main">
      <Button disabled={!editor.dirty || editor.busy} onClick={editor.cancel}>Batalkan perubahan</Button>
      <Button type="submit" variant="primary" icon="check" busy={editor.busy} busyLabel="Menyimpan…" disabled={!editor.canSave}>Simpan identitas</Button>
    </div>
  </div>;
}

function EditorBody({ editor }: { readonly editor: IdentityEditor }) {
  const guard = useUnsavedGuard(editor.dirty);
  const { draft, meta } = editor;
  if (!draft || !meta) return null;
  return <div className="identity-layout">
    <form className="identity-form" noValidate onSubmit={e => { e.preventDefault(); void editor.save(); }}>
      {!editor.canEdit && <p className="info-message">Hanya admin utama sekolah yang dapat mengubah identitas sekolah.</p>}
      <IdentityForm editor={editor} />
      {editor.error && <ErrorState message={editor.error} />}
      <ActionBar editor={editor} />
    </form>
    <IdentityPreview draft={draft} schoolName={meta.schoolName} logoUrl={meta.logoUrl} />
    {guard.pending && <UnsavedDialog onStay={guard.stay} onLeave={guard.leave} />}
  </div>;
}

/** Editor identitas sekolah (menggantikan Tema sekolah): nama, logo, warna, bentuk, kepadatan, huruf, dan pratinjau. */
export function IdentitySettings() {
  const { demo } = useHub();
  const editor = useIdentityEditor();
  const { load } = editor;
  return <div className="workspace-page identity-page">
    <PageHeader title="Identitas sekolah" description={DESCRIPTION} />
    {load.kind === "needs-school" ? <EmptyState icon="school" title="Pilih sekolah untuk mengatur identitasnya" text="Pilih sekolah lebih dulu, lalu atur nama, logo, warna, dan hurufnya."
        action={<Button variant="primary" icon="switch" onClick={() => window.dispatchEvent(new CustomEvent(OPEN_SWITCHER))}>Pilih sekolah</Button>} />
      : load.kind === "error" ? <ErrorState size="page" message={load.message} onRetry={editor.reload} />
      : load.kind === "loading" ? <Skeleton label="Memuat identitas sekolah" lines={5} />
      : <EditorBody editor={editor} />}
    {demo && load.kind === "ready" && <p className="identity-demo-note">Mode demo: warna bisa diterapkan untuk sesi ini; isian lain hanya dipratinjau.</p>}
  </div>;
}
