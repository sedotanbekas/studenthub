"use client";
import "@/styles/pages/account.css";
import { Checkbox } from "@/components/ui/field";
import { CATEGORY_HINTS, PREFS_FOOTNOTE, categoryLabel, toggleMuted } from "@/lib/frontend/notification-prefs-rules";
import { ADMIN_MUTABLE_CATEGORIES, normalizeMutedCategories, type AdminMutableCategory } from "@/lib/notifications/rules";

/**
 * Pilihan kabar sekolah untuk satu akun admin (N2): satu kotak centang per kategori, DICENTANG = DITERIMA. Nilai yang
 * dikirim = daftar kategori yang DIMATIKAN. Dipakai kartu Notifikasi (akun sendiri) dan aksi "Atur notifikasi".
 */
const asMuted = (value: unknown): AdminMutableCategory[] => (Array.isArray(value) ? normalizeMutedCategories(value.filter((v): v is AdminMutableCategory => typeof v === "string") as AdminMutableCategory[]) : []);

export function NotificationCategoriesField({ value, onChange, disabled = false }: { value: unknown; onChange: (next: AdminMutableCategory[]) => void; disabled?: boolean }) {
  const muted = asMuted(value);
  return <fieldset className="nested-field notification-categories">
    <legend>Kabar yang dikirim</legend>
    {ADMIN_MUTABLE_CATEGORIES.map(category => <Checkbox key={category} disabled={disabled} checked={!muted.includes(category)} label={categoryLabel(category)} hint={CATEGORY_HINTS[category]}
      onChange={e => onChange(toggleMuted(muted, category, e.target.checked))} />)}
    <small className="field-hint">{PREFS_FOOTNOTE}</small>
  </fieldset>;
}
