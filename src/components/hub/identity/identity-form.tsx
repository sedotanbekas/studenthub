"use client";
import { useSyncExternalStore, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { DISPLAY_NAME_MAX, SHORT_NAME_MAX, TAGLINE_MAX, monogram } from "@/lib/schools/identity-rules";
import { previewIdentity } from "@/lib/frontend/identity-editor-rules";
import { useHub } from "../context";
import { DensityChoices, FontChoices, ShapeChoices } from "./identity-choices";
import { IdentityColors } from "./identity-colors";
import { IdentityLogo } from "./identity-logo";
import type { IdentityEditor } from "./use-identity-editor";

const TEXT_MAX_LENGTH = 200;
const subscribeNever = (): (() => void) => () => undefined;

const withCounter = (text: ReactNode, length: number, max: number): ReactNode =>
  <>{text} <span className="identity-counter">{length}/{max}</span></>;

interface GroupProps { readonly editor: IdentityEditor }

/** Grup 1: nama tampilan, nama singkat, tagline, dan logo. */
function NameGroup({ editor }: GroupProps) {
  const { draft, meta, fieldErrors, canEdit, change } = editor;
  if (!draft || !meta) return null;
  const preview = previewIdentity(draft, meta.schoolName);
  return <Card title="Nama & logo" level={2}>
    <Field label="Nama tampilan" error={fieldErrors.displayName ?? null} hint={withCounter(`2–${DISPLAY_NAME_MAX} karakter. Kosongkan untuk memakai nama resmi: ${meta.schoolName}.`, draft.displayName.length, DISPLAY_NAME_MAX)}>
      <Input value={draft.displayName} disabled={!canEdit} maxLength={TEXT_MAX_LENGTH} autoComplete="off" onChange={e => change({ displayName: e.target.value })} />
    </Field>
    <Field label="Nama singkat" error={fieldErrors.shortName ?? null} hint={withCounter(`Dipakai di menu dan layar kecil. 2–${SHORT_NAME_MAX} karakter.`, draft.shortName.length, SHORT_NAME_MAX)}>
      <Input value={draft.shortName} placeholder={preview.shortName} disabled={!canEdit} maxLength={TEXT_MAX_LENGTH} autoComplete="off" onChange={e => change({ shortName: e.target.value })} />
    </Field>
    <Field label="Tagline" error={fieldErrors.tagline ?? null} hint={withCounter(`Satu baris, maksimal ${TAGLINE_MAX} karakter.`, draft.tagline.length, TAGLINE_MAX)}>
      <Input value={draft.tagline} disabled={!canEdit} maxLength={TEXT_MAX_LENGTH} autoComplete="off" onChange={e => change({ tagline: e.target.value })} />
    </Field>
    <IdentityLogo name={preview.displayName} logoUrl={meta.logoUrl} fallback={monogram(preview.displayName)} disabled={!canEdit} busy={editor.logoBusy} error={editor.logoError} onUpload={file => void editor.uploadLogo(file)} onRemove={() => void editor.removeLogo()} />
  </Card>;
}

/** Grup 6: tautan halaman masuk sekolah (`/s/<NPSN>`), salin & buka di tab baru. */
function LoginPageGroup({ loginPath }: { readonly loginPath: string | null }) {
  const { toast } = useHub();
  const origin = useSyncExternalStore(subscribeNever, () => window.location.origin, () => "");
  const url = loginPath ? `${origin}${loginPath}` : "";
  async function copy() {
    try { await navigator.clipboard.writeText(url); toast("Tautan halaman masuk disalin."); }
    catch { toast("Tautan belum dapat disalin. Salin manual dari kolom di atas."); }
  }
  return <Card title="Halaman masuk sekolah" level={2}>
    {loginPath ? <>
      <Field label="Tautan halaman masuk"><Input readOnly value={url} onFocus={e => e.currentTarget.select()} /></Field>
      <div className="identity-inline-actions">
        <Button icon="copy" onClick={() => void copy()}>Salin tautan</Button>
        <a className="button secondary" href={url} target="_blank" rel="noreferrer">Buka</a>
      </div>
    </> : <p className="info-message">Sekolah belum punya NPSN. Minta super admin melengkapinya agar halaman masuk sekolah aktif.</p>}
  </Card>;
}

/** Semua grup isian editor (≤7 isian per grup). */
export function IdentityForm({ editor }: GroupProps) {
  const { draft, meta, canEdit, change } = editor;
  if (!draft || !meta) return null;
  return <>
    <NameGroup editor={editor} />
    <Card title="Warna" level={2}>
      <IdentityColors colors={draft.colors} disabled={!canEdit} onChange={colors => change({ colors })} />
    </Card>
    <Card title="Bentuk" level={2}><ShapeChoices value={draft.shape} disabled={!canEdit} onChange={shape => change({ shape })} /></Card>
    <Card title="Kepadatan" level={2}>
      <DensityChoices value={draft.density} disabled={!canEdit} onChange={density => change({ density })} />
      <small className="field-hint">Ringkas hanya berlaku di komputer bermouse; di HP tetap lega agar mudah disentuh.</small>
    </Card>
    <Card title="Huruf" level={2}><FontChoices value={draft.fontPair} disabled={!canEdit} onChange={fontPair => change({ fontPair })} /></Card>
    <LoginPageGroup loginPath={meta.loginPath} />
  </>;
}
