"use client";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { SchoolLogo, type LogoSize } from "@/components/ui/avatar";
import { LOGO_ACCEPT } from "@/lib/frontend/identity-editor-rules";

interface LogoViewProps {
  readonly name: string;
  readonly logoUrl: string | null;
  readonly fallback: string;
  readonly size: LogoSize;
}

/** Logo sekolah; URL `blob:` (pratinjau mode demo) tidak boleh diberi `?size=` sehingga digambar langsung. */
export function LogoView({ name, logoUrl, fallback, size }: LogoViewProps) {
  if (logoUrl?.startsWith("blob:")) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="school-logo" src={logoUrl} width={size} height={size} alt="" decoding="async" />;
  }
  return <SchoolLogo name={name} logoUrl={logoUrl} fallback={fallback} size={size} />;
}

interface IdentityLogoProps extends Omit<LogoViewProps, "size"> {
  readonly disabled: boolean;
  readonly busy: boolean;
  readonly error: string;
  readonly onUpload: (file: File) => void;
  readonly onRemove: () => void;
}

/** Logo: pratinjau 96px, unggah/ganti, dan hapus dua langkah. Berkas langsung dikirim (tanpa menunggu Simpan). */
export function IdentityLogo({ name, logoUrl, fallback, disabled, busy, error, onUpload, onRemove }: IdentityLogoProps) {
  const input = useRef<HTMLInputElement>(null);
  const [confirming, setConfirming] = useState(false);
  const hint = "JPEG, PNG, atau WebP, maksimal 2 MB, sisi terpendek minimal 64 piksel.";
  return <div className="identity-logo-field">
    <span className="field-label" id="identity-logo-label">Logo</span>
    <div className="identity-logo-row" role="group" aria-labelledby="identity-logo-label">
      <LogoView name={name} logoUrl={logoUrl} fallback={fallback} size={96} />
      <div className="identity-logo-actions">
        <input ref={input} type="file" accept={LOGO_ACCEPT} hidden aria-label="Berkas logo" data-testid="logo-file"
          onChange={e => { const file = e.target.files?.[0]; e.target.value = ""; if (file) onUpload(file); }} />
        <Button icon="upload" disabled={disabled} busy={busy} busyLabel="Mengunggah…" onClick={() => input.current?.click()}>{logoUrl ? "Ganti logo" : "Unggah logo"}</Button>
        {logoUrl && !confirming && <Button variant="ghost" disabled={disabled || busy} onClick={() => setConfirming(true)}>Hapus logo</Button>}
        {logoUrl && confirming && <>
          <Button variant="danger" disabled={disabled || busy} onClick={() => { setConfirming(false); onRemove(); }}>Ya, hapus logo</Button>
          <Button variant="ghost" onClick={() => setConfirming(false)}>Batal</Button>
        </>}
      </div>
    </div>
    <small className="field-hint">{hint}</small>
    {error && <span className="field-error" role="alert">{error}</span>}
  </div>;
}
