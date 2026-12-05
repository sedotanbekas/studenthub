import { THEME_VARIABLE_NAMES, type Appearance } from "@/lib/schools/identity-rules";
import { DEFAULT_THEME, resolveTheme, themeVariables, type SchoolThemeColors } from "@/lib/schools/theme-rules";
import { CONTRAST_KEY } from "./appearance-rules";

/**
 * Menerapkan tampilan di browser: token CSS inline di <html> (turunan color-mix di :root ikut berubah),
 * atribut bentuk/kepadatan/huruf, logo sekolah, warna bilah browser HP, dan mode kontras tinggi. Warna selalu
 * lewat resolveTheme/Appearance tervalidasi (hex) sebelum setProperty — tidak pernah disisipkan ke string <style>.
 */
const DEMO_THEME_KEY = "studenthub_demo_theme";
const BANNER_VARIABLE = "--banner";
const LOGO_VARIABLE = "--school-logo";
const LOGO_PREVIEW_SIZE = 256;

interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** Pasangan [token, nilai]; nilai null = hapus token (kembali ke bawaan CSS). */
export function themeStyleEntries(theme: SchoolThemeColors | null): [string, string | null][] {
  const vars = theme ? themeVariables(resolveTheme(theme)) : null;
  return THEME_VARIABLE_NAMES.map(name => [name, vars?.[name] ?? null]);
}

function setThemeColorMeta(content: string): void {
  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!meta) { meta = document.createElement("meta"); meta.name = "theme-color"; document.head.append(meta); }
  meta.content = content;
}

export function applyTheme(theme: SchoolThemeColors | null): void {
  const root = document.documentElement;
  for (const [name, value] of themeStyleEntries(theme)) {
    if (value) root.style.setProperty(name, value);
    else root.style.removeProperty(name);
  }
  setThemeColorMeta(themeVariables(theme ? resolveTheme(theme) : DEFAULT_THEME)[BANNER_VARIABLE]!);
}

export interface AppearanceEntries {
  readonly vars: [string, string | null][];
  readonly attributes: { readonly shape: string | null; readonly density: string | null; readonly font: string | null };
  readonly logo: string | null;
  readonly banner: string;
}

/** Rencana penerapan (murni, diuji): null = lepas semuanya, kembali ke bawaan studenthub.id. */
export function appearanceStyleEntries(appearance: Appearance | null): AppearanceEntries {
  const vars = THEME_VARIABLE_NAMES.map((name): [string, string | null] => [name, appearance?.vars[name] ?? null]);
  return {
    vars,
    attributes: { shape: appearance?.shape ?? null, density: appearance?.density ?? null, font: appearance?.font ?? null },
    logo: appearance?.logo ? `url("${appearance.logo}&size=${LOGO_PREVIEW_SIZE}")` : null,
    banner: appearance?.vars[BANNER_VARIABLE] ?? themeVariables(DEFAULT_THEME)[BANNER_VARIABLE]!,
  };
}

function setOrRemoveAttribute(root: HTMLElement, key: "shape" | "density" | "font", value: string | null): void {
  if (value) root.dataset[key] = value;
  else delete root.dataset[key];
}

export function applyAppearance(appearance: Appearance | null): void {
  const root = document.documentElement;
  const entries = appearanceStyleEntries(appearance);
  for (const [name, value] of entries.vars) {
    if (value) root.style.setProperty(name, value);
    else root.style.removeProperty(name);
  }
  setOrRemoveAttribute(root, "shape", entries.attributes.shape);
  setOrRemoveAttribute(root, "density", entries.attributes.density);
  setOrRemoveAttribute(root, "font", entries.attributes.font);
  if (entries.logo) { root.style.setProperty(LOGO_VARIABLE, entries.logo); root.dataset.schoolLogo = "1"; }
  else { root.style.removeProperty(LOGO_VARIABLE); delete root.dataset.schoolLogo; }
  setThemeColorMeta(entries.banner);
}

export function readDemoTheme(storage: KeyValueStorage): SchoolThemeColors | null {
  try {
    const raw = storage.getItem(DEMO_THEME_KEY);
    return raw ? resolveTheme(JSON.parse(raw) as Record<string, unknown>) : null;
  } catch { return null; } // data sesi rusak: pakai tema bawaan
}

export function writeDemoTheme(storage: KeyValueStorage, theme: SchoolThemeColors | null): void {
  if (theme) storage.setItem(DEMO_THEME_KEY, JSON.stringify(resolveTheme(theme)));
  else storage.removeItem(DEMO_THEME_KEY);
}

/** Pilihan "Tampilan kontras tinggi" per perangkat; penyimpanan diblokir = mati. */
export function readContrast(storage: KeyValueStorage): boolean {
  try { return storage.getItem(CONTRAST_KEY) === "more"; } catch { return false; }
}

export function writeContrast(storage: KeyValueStorage, on: boolean): void {
  try { if (on) storage.setItem(CONTRAST_KEY, "more"); else storage.removeItem(CONTRAST_KEY); } catch { /* penyimpanan diblokir: pilihan berlaku sampai halaman dimuat ulang */ }
}

export function applyContrast(on: boolean): void {
  if (on) document.documentElement.dataset.contrast = "more";
  else delete document.documentElement.dataset.contrast;
}
