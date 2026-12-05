"use client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ProviderCredit } from "@/components/ui/provider-credit";
import { Stat } from "@/components/ui/stat";
import { previewIdentity, type IdentityDraft } from "@/lib/frontend/identity-editor-rules";
import { identityAttributes, identityVariables, monogram } from "@/lib/schools/identity-rules";
import { LogoView } from "./identity-logo";

interface IdentityPreviewProps {
  readonly draft: IdentityDraft;
  readonly schoolName: string;
  readonly logoUrl: string | null;
}

/**
 * Pratinjau hidup. Variabel & atribut identitas HANYA dipasang di panel ini (data-identity-scope), jadi aplikasi
 * tidak berubah sebelum disimpan. `inert`: isinya contoh, tidak bisa difokus atau ditekan.
 */
export function IdentityPreview({ draft, schoolName, logoUrl }: IdentityPreviewProps) {
  const identity = previewIdentity(draft, schoolName);
  return <div className="identity-preview-wrap">
    <h2 className="identity-preview-title">Pratinjau</h2>
    <div className="identity-preview" role="group" aria-label="Pratinjau" data-identity-scope {...identityAttributes(identity)} style={identityVariables(draft.colors)}>
      <div inert className="identity-preview-body">
        <div className="identity-preview-banner">
          <LogoView name={identity.displayName} logoUrl={logoUrl} fallback={monogram(identity.displayName)} size={48} />
          <strong>{identity.displayName}</strong>
          {identity.tagline && <span>{identity.tagline}</span>}
          <ProviderCredit tone="on-banner" />
        </div>
        <div className="identity-preview-row">
          <span className="identity-preview-nav"><Icon name="grid" size={18} />Beranda</span>
          <span className="identity-preview-nav is-muted"><Icon name="check" size={18} />{identity.shortName}</span>
        </div>
        <div className="identity-preview-row">
          <Button variant="primary" tabIndex={-1}>Tombol utama</Button>
          <Button tabIndex={-1}>Tombol biasa</Button>
        </div>
        <div className="identity-preview-row">
          <Stat label="Hadir hari ini" value="312" icon="check" note="dari 340 siswa" />
          <Badge tone="success">Tepat waktu</Badge>
        </div>
      </div>
    </div>
  </div>;
}
