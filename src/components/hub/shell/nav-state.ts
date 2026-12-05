"use client";
import { useCallback, useState } from "react";

/** Status buka/tutup grup menu per perangkat: `localStorage.studenthub_nav_groups` = `{ [groupId]: boolean }`. */
export const NAV_GROUPS_KEY = "studenthub_nav_groups";

/** Hanya nilai boolean yang diterima; data rusak = kosong (bawaan grup berlaku). */
export function parseNavGroups(raw: string | null): Record<string, boolean> {
  if (!raw) return {};
  try {
    const data: unknown = JSON.parse(raw);
    if (typeof data !== "object" || data === null || Array.isArray(data)) return {};
    return Object.fromEntries(Object.entries(data).filter((entry): entry is [string, boolean] => typeof entry[1] === "boolean"));
  } catch {
    return {};
  }
}

function readStored(): Record<string, boolean> {
  try { return parseNavGroups(localStorage.getItem(NAV_GROUPS_KEY)); } catch { return {}; }
}

/** Grup yang dibuka/ditutup pengguna; disimpan agar bertahan antarkunjungan (penyimpanan diblokir = hanya sesi ini). */
export function useNavGroupState(): { stored: Readonly<Record<string, boolean>>; setOpen: (id: string, open: boolean) => void } {
  const [stored, setStored] = useState<Record<string, boolean>>(readStored);
  const setOpen = useCallback((id: string, open: boolean) => {
    setStored(prev => {
      const next = { ...prev, [id]: open };
      try { localStorage.setItem(NAV_GROUPS_KEY, JSON.stringify(next)); } catch { /* penyimpanan diblokir */ }
      return next;
    });
  }, []);
  return { stored, setOpen };
}
