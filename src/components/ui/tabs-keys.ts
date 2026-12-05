/**
 * Indeks tujuan untuk tombol keyboard pada tablist/radiogroup (melingkar), melewati opsi nonaktif.
 * `vertical` = panah atas/bawah ikut dihitung (segmented). null = tombol lain atau tak ada opsi aktif.
 */
export function targetIndex(key: string, index: number, disabled: readonly boolean[], vertical: boolean): number | null {
  const count = disabled.length;
  if (count <= 0) return null;
  if (key === "Home") return firstEnabled(disabled, 0, 1);
  if (key === "End") return firstEnabled(disabled, count - 1, -1);
  const step = stepFor(key, vertical);
  if (step === 0) return null;
  return firstEnabled(disabled, (index + step + count) % count, step);
}

/** Indeks aktif pertama mulai dari `from` ke arah `step` (melingkar), atau null bila semua nonaktif. */
function firstEnabled(disabled: readonly boolean[], from: number, step: number): number | null {
  const count = disabled.length;
  for (let i = 0; i < count; i += 1) {
    const candidate = (from + step * i + count * count) % count;
    if (!disabled[candidate]) return candidate;
  }
  return null;
}

function stepFor(key: string, vertical: boolean): number {
  if (key === "ArrowRight") return 1;
  if (key === "ArrowLeft") return -1;
  if (vertical && key === "ArrowDown") return 1;
  if (vertical && key === "ArrowUp") return -1;
  return 0;
}
