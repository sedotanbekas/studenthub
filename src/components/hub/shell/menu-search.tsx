"use client";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { usePathname } from "next/navigation";
import { Dialog, DialogBody } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import { asIconName } from "@/components/ui/icon-paths";
import { searchModules, type NavGroup, type NavItem } from "@/lib/frontend/nav-rules";
import { HubLink } from "../hub-link";
import "@/styles/patterns/menu-search.css";

const LIST_ID = "menu-search-list";
const MAX_RESULTS = 12;
const optionId = (key: string): string => `menu-search-option-${key}`;

interface MenuSearchProps { readonly groups: readonly NavGroup[]; readonly onClose: () => void }
interface Entry { readonly item: NavItem; readonly groupLabel: string }

/** Semua item dalam urutan menu (kueri kosong), atau hasil pencarian berskor (nav-rules.searchModules). */
function entriesFor(query: string, groups: readonly NavGroup[]): Entry[] {
  const labelOf = new Map(groups.flatMap(group => group.items.map((item): [string, string] => [item.key, group.label ?? "Beranda"])));
  const items = query.trim() ? searchModules(query, groups, MAX_RESULTS) : groups.flatMap(group => group.items);
  return items.map(item => ({ item, groupLabel: labelOf.get(item.key) ?? "" }));
}

/** Palet "Cari menu" (Ctrl/⌘K); dimuat malas saat pertama dibuka (bukan bagian bundel awal). */
export default function MenuSearch({ groups, onClose }: MenuSearchProps) {
  const pathname = usePathname();
  const firstPath = useRef(pathname);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const entries = useMemo(() => entriesFor(query, groups), [query, groups]);
  const current = entries[Math.min(active, entries.length - 1)];
  // Pindah halaman (mis. setelah "Buang perubahan") menutup palet.
  useEffect(() => { if (pathname !== firstPath.current) onClose(); }, [pathname, onClose]);
  // Enter = klik tautan opsi: penjaga perubahan belum disimpan (klik tertangkap) ikut berlaku seperti klik biasa.
  const open = (entry: Entry | undefined) => {
    if (!entry) return;
    document.getElementById(optionId(entry.item.key))?.querySelector("a")?.click();
    onClose();
  };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive(index => (index + step + entries.length) % Math.max(entries.length, 1));
    } else if (event.key === "Enter") { event.preventDefault(); open(current); }
  };
  return <Dialog title="Cari menu" variant="sheet" onClose={onClose}>
    <DialogBody>
      <Field label="Cari menu">
        <Input role="combobox" aria-expanded={entries.length > 0} aria-controls={LIST_ID} aria-activedescendant={current ? optionId(current.item.key) : undefined} aria-autocomplete="list"
          data-autofocus autoComplete="off" placeholder="Ketik nama menu, mis. absen" value={query} onChange={event => { setQuery(event.target.value); setActive(0); }} onKeyDown={onKeyDown} />
      </Field>
      {entries.length === 0 && <div className="menu-search-empty" role="status"><strong>Tidak ada menu yang cocok.</strong><small>Coba kata lain, mis. absen, SPP, atau guru.</small></div>}
      <ul id={LIST_ID} className="menu-search-list" role="listbox" aria-label="Hasil pencarian menu" hidden={entries.length === 0}>
        {entries.map(entry => <li key={entry.item.key} id={optionId(entry.item.key)} role="option" aria-selected={entry === current} className="menu-search-option"
          onMouseMove={() => setActive(entries.indexOf(entry))}>
          <HubLink href={entry.item.href} tabIndex={-1} onClick={onClose}><Icon name={asIconName(entry.item.icon)} size={20} /><span>{entry.item.label}</span><small>{entry.groupLabel}</small></HubLink>
        </li>)}
      </ul>
    </DialogBody>
  </Dialog>;
}
