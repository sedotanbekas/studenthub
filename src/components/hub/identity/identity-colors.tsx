"use client";
import { useState } from "react";
import { Field, Input } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import { presetKeyOf } from "@/lib/frontend/identity-editor-rules";
import { primaryClash } from "@/lib/schools/identity-rules";
import { THEME_PRESETS, normalizeHex, themeVariables, type SchoolThemeColors, type ThemeKey } from "@/lib/schools/theme-rules";

/** Lima warna tema; `token` = variabel turunan yang dipakai membandingkan warna yang diterapkan. */
const FIELDS: readonly { key: ThemeKey; label: string; hint: string; token?: string }[] = [
  { key: "primaryColor", label: "Warna primer", hint: "Tombol utama, menu aktif, tautan, dan cincin fokus.", token: "--primary" },
  { key: "secondaryColor", label: "Warna sekunder", hint: "Avatar, ikon pendamping, dan aksen kedua.", token: "--secondary" },
  { key: "bannerColor", label: "Warna banner", hint: "Kartu identitas siswa, panel halaman masuk, dan bilah browser HP.", token: "--banner" },
  { key: "animationColor", label: "Warna animasi", hint: "Pendar latar, pemuat, kilau kartu, dan efek sentuh." },
  { key: "logoColor", label: "Warna logo", hint: "Ikon sekolah di menu, ikon pintasan, dan kop rapor (logo studenthub.id tetap berwarna aslinya).", token: "--logo" },
];

const CLASH_TEXT = "Warna primer mirip merah tanda bahaya. Tombol utama bisa disangka tombol hapus.";

interface IdentityColorsProps {
  readonly colors: SchoolThemeColors;
  readonly disabled: boolean;
  readonly onChange: (colors: SchoolThemeColors) => void;
}

/** Palet awal + lima isian warna. Warna apa pun diterima; turunan tema menjaga teks tetap terbaca. */
export function IdentityColors({ colors, disabled, onChange }: IdentityColorsProps) {
  const selected = presetKeyOf(colors);
  return <>
    <div className="identity-presets" role="group" aria-labelledby="identity-presets-label">
      <p className="field-label" id="identity-presets-label">Mulai dari palet</p>
      <div className="identity-preset-grid">
        {THEME_PRESETS.map(p => <button key={p.key} type="button" disabled={disabled} className="identity-preset" aria-pressed={selected === p.key} onClick={() => onChange(p.colors)}>
          <span className="identity-swatches" aria-hidden="true">{FIELDS.map(f => <i key={f.key} style={{ background: p.colors[f.key] }} />)}</span>
          <strong>{p.label}</strong>
        </button>)}
      </div>
    </div>
    <div className="identity-color-fields">
      {FIELDS.map(f => <ColorField key={f.key} field={f} value={colors[f.key]} theme={colors} disabled={disabled} onChange={value => onChange({ ...colors, [f.key]: value })} />)}
      {primaryClash(colors.primaryColor) && <p className="warning-message identity-clash" role="status"><Icon name="alert" size={18} />{CLASH_TEXT}</p>}
    </div>
  </>;
}

interface ColorFieldProps {
  readonly field: (typeof FIELDS)[number];
  readonly value: string;
  readonly theme: SchoolThemeColors;
  readonly disabled: boolean;
  readonly onChange: (value: string) => void;
}

function ColorField({ field, value, theme, disabled, onChange }: ColorFieldProps) {
  const [text, setText] = useState(value);
  const [synced, setSynced] = useState(value);
  if (synced !== value) { setSynced(value); setText(value); } // ikuti perubahan dari palet / batalkan
  const applied = field.token ? themeVariables(theme)[field.token] : undefined;
  const hint = <>{field.hint}{applied !== undefined && applied !== value && <span className="identity-color-note"> Disesuaikan otomatis menjadi {applied} agar teks di atasnya tetap terbaca.</span>}</>;
  return <Field label={field.label} hint={hint}>
    <div className="identity-color-row">
      <span className="identity-color-swatch" style={{ background: value }}>
        <input type="color" value={value} disabled={disabled} aria-label={`${field.label} (pemilih warna)`} onChange={e => onChange(normalizeHex(e.target.value) ?? value)} />
      </span>
      <Input value={text} disabled={disabled} maxLength={7} spellCheck={false} autoComplete="off"
        onChange={e => { setText(e.target.value); const hex = normalizeHex(e.target.value); if (hex) onChange(hex); }} onBlur={() => setText(value)} />
    </div>
  </Field>;
}
