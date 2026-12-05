"use client";
import type { ReactNode } from "react";
import { DENSITIES, FONT_PAIRS, SHAPES, type Density, type FontPair, type Shape } from "@/lib/schools/identity-rules";

interface ChoiceGroupProps<T extends string> {
  readonly name: string;
  readonly label: string;
  readonly value: T;
  readonly options: readonly { readonly value: T; readonly title: string; readonly sample: ReactNode }[];
  readonly disabled: boolean;
  readonly onChange: (value: T) => void;
}

/** Radio bergaya kartu: input asli (papan ketik & pembaca layar bekerja), contoh visual disembunyikan dari pembaca layar. */
function ChoiceGroup<T extends string>({ name, label, value, options, disabled, onChange }: ChoiceGroupProps<T>) {
  return <div className="identity-choices" role="radiogroup" aria-label={label}>
    {options.map(o => <label key={o.value} className="identity-choice">
      <input type="radio" name={name} value={o.value} checked={value === o.value} disabled={disabled} onChange={() => onChange(o.value)} />
      <span className="identity-choice-title">{o.title}</span>
      <span className="identity-choice-sample" aria-hidden="true">{o.sample}</span>
    </label>)}
  </div>;
}

const SHAPE_TITLES: Readonly<Record<Shape, string>> = { tegas: "Tegas", seimbang: "Seimbang (bawaan)", bulat: "Bulat" };
const DENSITY_TITLES: Readonly<Record<Density, string>> = { lega: "Lega (bawaan)", ringkas: "Ringkas" };
const FONT_TITLES: Readonly<Record<FontPair, string>> = { modern: "Modern (bawaan)", ramah: "Ramah", jelas: "Jelas", klasik: "Klasik", teknik: "Teknik" };

interface ChoiceProps<T extends string> {
  readonly value: T;
  readonly disabled: boolean;
  readonly onChange: (value: T) => void;
}

export function ShapeChoices({ value, disabled, onChange }: ChoiceProps<Shape>) {
  const options = SHAPES.map(s => ({ value: s, title: SHAPE_TITLES[s], sample: <span className="identity-shape-sample" data-shape={s}><i className="identity-sample-button" /><i className="identity-sample-card" /></span> }));
  return <ChoiceGroup name="identity-shape" label="Bentuk" value={value} options={options} disabled={disabled} onChange={onChange} />;
}

export function DensityChoices({ value, disabled, onChange }: ChoiceProps<Density>) {
  const options = DENSITIES.map(d => ({ value: d, title: DENSITY_TITLES[d], sample: <span className="identity-density-sample" data-density-sample={d}><i /><i /><i /></span> }));
  return <ChoiceGroup name="identity-density" label="Kepadatan" value={value} options={options} disabled={disabled} onChange={onChange} />;
}

export function FontChoices({ value, disabled, onChange }: ChoiceProps<FontPair>) {
  const options = FONT_PAIRS.map(f => ({ value: f, title: FONT_TITLES[f], sample: <span className="identity-font-sample" data-font={f}>Aa — Rapor Semester Ganjil</span> }));
  return <ChoiceGroup name="identity-font" label="Huruf" value={value} options={options} disabled={disabled} onChange={onChange} />;
}
