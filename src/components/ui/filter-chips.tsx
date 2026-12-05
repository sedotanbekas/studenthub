"use client";
import { Icon } from "./icon";
import { Tabs } from "./tabs";

export interface ChipOption {
  readonly value: string;
  readonly label: string;
}

export interface FilterChipsProps {
  readonly label: string;
  readonly options: readonly ChipOption[];
  readonly value: string | undefined;
  readonly onChange: (value: string) => void;
}

export interface ActiveFilter {
  /** Kunci filter; label mis. "Status: Menunggu". */
  readonly key: string;
  readonly label: string;
}

export interface ActiveFiltersProps {
  readonly filters: readonly ActiveFilter[];
  readonly onRemove: (key: string) => void;
  readonly onClear?: () => void;
}

export function FilterChips({ label, options, value, onChange }: FilterChipsProps) {
  return <Tabs variant="segmented" className="filter-chips" label={label} options={options} value={value} onChange={onChange} />;
}

export function ActiveFilters({ filters, onRemove, onClear }: ActiveFiltersProps) {
  if (!filters.length) return null;
  return <ul className="active-filters" aria-label="Filter aktif">
    {filters.map(f => <li key={f.key}><span className="chip">{f.label}<button type="button" className="chip-remove" aria-label={`Hapus filter ${f.label}`} onClick={() => onRemove(f.key)}><Icon name="close" size={14} /></button></span></li>)}
    {onClear && <li><button type="button" className="text-button" onClick={onClear}>Hapus semua</button></li>}
  </ul>;
}
