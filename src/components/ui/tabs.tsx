"use client";
import { useEffect, useRef, type KeyboardEvent } from "react";
import { cx } from "./cx";
import { targetIndex } from "./tabs-keys";

export interface TabOption<T extends string> {
  readonly value: T;
  readonly label: string;
  readonly count?: number;
  readonly disabled?: boolean;
}

export interface TabsProps<T extends string> {
  readonly options: readonly TabOption<T>[];
  readonly value: T | undefined;
  readonly onChange: (value: T) => void;
  /** aria-label grup. */
  readonly label: string;
  readonly variant?: "tabs" | "segmented";
  /** id tab = `${idPrefix}-${value}` (bawaan "tab"). */
  readonly idPrefix?: string;
  /** aria-controls tab aktif (variant tabs). */
  readonly panelId?: string;
  readonly className?: string;
}

/** Tab/segmen dengan roving tabindex; panah = pilih + pindahkan fokus (melingkar), Home/End ke ujung. */
export function Tabs<T extends string>({ options, value, onChange, label, variant = "tabs", idPrefix = "tab", panelId, className }: TabsProps<T>) {
  const ref = useRef<HTMLDivElement>(null);
  const segmented = variant === "segmented";
  const role = segmented ? "radio" : "tab";
  // Segmented di HP bisa digeser: pilihan aktif digulir ke tengah bila kontrol meluap.
  useEffect(() => {
    if (!segmented) return;
    const box = ref.current;
    const active = box?.querySelector<HTMLElement>("[aria-checked=\"true\"]");
    if (!active || !box || box.scrollWidth <= box.clientWidth) return;
    box.scrollTo({ left: active.offsetLeft - (box.clientWidth - active.offsetWidth) / 2, behavior: "smooth" });
  }, [segmented, value]);
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!options.length) return;
    const current = Math.max(0, options.findIndex(o => o.value === value));
    const next = targetIndex(e.key, current, options.map(o => Boolean(o.disabled)), segmented);
    const option = next === null ? undefined : options[next];
    if (next === null || !option) return;
    e.preventDefault();
    if (option.value !== value) onChange(option.value);
    e.currentTarget.querySelectorAll<HTMLButtonElement>(`[role="${role}"]`)[next]?.focus();
  };
  // Tab stop = opsi aktif bila tidak nonaktif; selain itu opsi pertama yang aktif (roving tabindex).
  const selected = options.find(o => o.value === value);
  const tabStop = selected && !selected.disabled ? selected.value : options.find(o => !o.disabled)?.value;
  return <div ref={ref} role={segmented ? "radiogroup" : "tablist"} aria-label={label} className={segmented ? cx("segmented", className) : cx("monitor-tabs view-tabs", className)} onKeyDown={onKey}>
    {options.map(o => {
      const active = o.value === value;
      const common = { type: "button" as const, disabled: o.disabled, tabIndex: o.value === tabStop ? 0 : -1, onClick: () => onChange(o.value) };
      return segmented
        ? <button key={o.value} {...common} role="radio" aria-checked={active} className={active ? "on" : undefined}>{o.label}</button>
        : <button key={o.value} {...common} role="tab" id={`${idPrefix}-${o.value}`} aria-selected={active} aria-controls={active ? panelId : undefined} className="monitor-tab">
          {o.label}{o.count !== undefined && <span className="count-badge">{o.count}</span>}
        </button>;
    })}
  </div>;
}
