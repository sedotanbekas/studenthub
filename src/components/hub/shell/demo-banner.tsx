"use client";
import { Icon } from "@/components/ui/icon";
import { DEMO_PERSONAS, demoPersonaForUser } from "@/lib/frontend/demo-personas";
import type { Identity } from "@/lib/frontend/types";

interface DemoBannerProps { readonly me: Identity; readonly onPersona: (key: string) => void; readonly onExit: () => Promise<void> }

/** Pita mode demo: ganti persona atau keluar demo. */
export function DemoBanner({ me, onPersona, onExit }: DemoBannerProps) {
  return <div className="demo-banner">
    <span><Icon name="spark" size={16} /> Mode demo · data contoh</span>
    <select aria-label="Peran demo" value={demoPersonaForUser(me.user.id)?.key ?? "SCHOOL_ADMIN"} onChange={e => onPersona(e.target.value)}>{DEMO_PERSONAS.map(p => <option key={p.key} value={p.key}>{p.label}</option>)}</select>
    <button type="button" className="text-button" onClick={() => void onExit()}>Keluar demo <Icon name="arrow" size={15} /></button>
  </div>;
}
