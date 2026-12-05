/**
 * Indeks tujuan untuk tombol keyboard pada tablist/radiogroup (melingkar). `vertical` = panah atas/bawah ikut
 * dihitung (segmented). null = tombol lain atau tidak ada item (tidak ditangani).
 */
export function targetIndex(key: string, index: number, count: number, vertical: boolean): number | null {
  if (count <= 0) return null;
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  const step = stepFor(key, vertical);
  return step === 0 ? null : (index + step + count) % count;
}

function stepFor(key: string, vertical: boolean): number {
  if (key === "ArrowRight") return 1;
  if (key === "ArrowLeft") return -1;
  if (vertical && key === "ArrowDown") return 1;
  if (vertical && key === "ArrowUp") return -1;
  return 0;
}
