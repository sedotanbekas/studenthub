import { THEME_VARIABLE_NAMES } from "@/lib/schools/identity-rules";

/**
 * Tampilan tanpa kedip (spesifikasi 06-ui-ux §5.7): skrip boot sebaris memasang kontras tinggi dan — hanya untuk
 * pengguna yang sudah masuk — warna/bentuk/kepadatan/huruf/logo sekolah dari cache `localStorage.studenthub_identity`
 * SEBELUM lukisan pertama. Tamu tidak pernah menerima identitas sekolah (login umum tetap bermerek studenthub.id).
 */
export const CONTRAST_KEY = "studenthub_contrast";
/** Kunci lama (mode kaca "off" = kontras tinggi); dimigrasi sekali oleh appearanceBoot lalu dihapus. */
export const LEGACY_GLASS_KEY = "studenthub_glass";

interface BootStorage { getItem(key: string): string | null; setItem(key: string, value: string): void; removeItem(key: string): void }
interface BootRoot { dataset: Record<string, string | undefined>; style: { setProperty(name: string, value: string): void } }

/**
 * WAJIB mandiri (tanpa impor, konstanta modul, atau fungsi bertetangga) karena diserialisasi lewat toString();
 * validasi cache sama ketatnya dengan parseAppearance (src/lib/schools/identity-rules.ts) dan diuji berdampingan.
 */
export function appearanceBoot(storage: BootStorage, root: BootRoot, applyIdentity: boolean, allowedVars: readonly string[]): void {
  let contrast = storage.getItem("studenthub_contrast");
  if (contrast === null && storage.getItem("studenthub_glass") === "off") {
    storage.setItem("studenthub_contrast", "more");
    storage.removeItem("studenthub_glass");
    contrast = "more";
  }
  if (contrast === "more") root.dataset.contrast = "more";
  if (!applyIdentity) return;
  let data: Record<string, unknown> | null = null;
  try { data = JSON.parse(storage.getItem("studenthub_identity") || "null"); } catch { data = null; }
  if (!data || typeof data !== "object" || Array.isArray(data) || data.v !== 1) return;
  const vars = data.vars as Record<string, unknown> | null;
  if (!vars || typeof vars !== "object" || Array.isArray(vars) || Object.keys(vars).length !== allowedVars.length) return;
  for (const name of allowedVars) { const value = vars[name]; if (typeof value !== "string" || !/^#[0-9a-f]{6}$/.test(value)) return; }
  const name = data.name;
  const logo = data.logo;
  const forbidden = /[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF<>]/;
  if (typeof name !== "string" || name.length < 1 || name.length > 60 || forbidden.test(name)) return;
  if (logo !== null && !(typeof logo === "string" && /^\/api\/v1\/public\/schools\/[a-z0-9]+\/logo\?v=\d+$/.test(logo))) return;
  if (data.loginPath !== null && !(typeof data.loginPath === "string" && /^\/s\/\d{8}$/.test(data.loginPath))) return;
  if (["tegas", "seimbang", "bulat"].indexOf(data.shape as string) < 0 || ["lega", "ringkas"].indexOf(data.density as string) < 0) return;
  if (["modern", "ramah", "jelas", "klasik", "teknik"].indexOf(data.font as string) < 0) return;
  root.dataset.shape = data.shape as string;
  root.dataset.density = data.density as string;
  root.dataset.font = data.font as string;
  for (const key of allowedVars) root.style.setProperty(key, vars[key] as string);
  if (logo) { root.style.setProperty("--school-logo", 'url("' + logo + '&size=256")'); root.dataset.schoolLogo = "1"; }
}

/** Isi <script> boot: galat apa pun ditelan (halaman tetap tampil dengan tampilan bawaan). */
export function appearanceBootScript(applyIdentity: boolean): string {
  return `try{(${appearanceBoot.toString()})(localStorage,document.documentElement,${applyIdentity},${JSON.stringify(THEME_VARIABLE_NAMES)})}catch(e){}`;
}
