"use client";
import { useCallback, useEffect, useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { api, scoped } from "@/lib/frontend/api";
import {
  colorsChanged,
  draftFromDto,
  identityBody,
  identityChanged,
  identityFieldErrors,
  logoFileProblem,
  presetKeyOf,
  resetBody,
  type IdentityDraft,
  type IdentityFieldErrors,
} from "@/lib/frontend/identity-editor-rules";
import { picksSchool } from "@/lib/frontend/modules";
import type { SchoolThemeDto } from "@/lib/frontend/types";
import { resolveIdentity } from "@/lib/schools/identity-rules";
import type { SchoolIdentityDto } from "@/lib/schools/identity-schemas";
import { DEFAULT_THEME, resolveTheme, type SchoolThemeColors } from "@/lib/schools/theme-rules";
import { useHub, type HubContextValue } from "../context";

/** Info sekolah yang ikut dimuat bersama isian (tidak diedit di formulir). */
export interface IdentityMeta {
  readonly schoolName: string;
  readonly loginPath: string | null;
  readonly logoUrl: string | null;
}

export type EditorLoad =
  | { readonly kind: "needs-school" }
  | { readonly kind: "loading" }
  | { readonly kind: "error"; readonly message: string }
  | { readonly kind: "ready" };

interface SaveOutcome { readonly savedColors: boolean; readonly savedIdentity: boolean; readonly error: string | null }

const messageOf = (e: unknown, fallback: string): string => (e instanceof Error ? e.message : fallback);

async function loadServer(schoolId: string): Promise<{ identity: SchoolIdentityDto; theme: SchoolThemeColors }> {
  const [identity, theme] = await Promise.all([api(scoped("/school/identity", schoolId)), api(scoped("/school/theme", schoolId))]);
  return { identity: identity.data as SchoolIdentityDto, theme: resolveTheme(theme.data as SchoolThemeDto) };
}

/** Isian awal mode demo: dari persona (nama sekolah, tema sesi); logo & identitas lain hanya pratinjau. */
function loadDemo(me: HubContextValue["me"]): { draft: IdentityDraft; meta: IdentityMeta } {
  const name = me.school?.name ?? "Sekolah";
  const identity = resolveIdentity(me.school?.identity, name);
  return { draft: draftFromDto(identity, resolveTheme(me.school?.theme)), meta: { schoolName: name, loginPath: me.school?.loginPath ?? null, logoUrl: me.school?.identity?.logoUrl ?? null } };
}

/** Status muat + isian tersimpan/draf. `reload` memuat ulang (tombol "Coba lagi"). */
function useEditorData() {
  const { me, demo, schoolId } = useHub();
  const needsSchool = picksSchool(me.user.role) && !schoolId && !demo;
  const [state, setState] = useState<EditorLoad>({ kind: "loading" });
  const [saved, setSaved] = useState<IdentityDraft | null>(null);
  const [draft, setDraft] = useState<IdentityDraft | null>(null);
  const [meta, setMeta] = useState<IdentityMeta | null>(null);
  const [attempt, setAttempt] = useState(0);
  // Demo: persona dibaca sekali per pemasangan; tema demo yang baru disimpan tidak boleh menimpa pratinjau isian lain.
  const demoMe = demo ? me : null;
  useEffect(() => {
    if (needsSchool) return;
    let active = true;
    const start = (next: IdentityDraft, nextMeta: IdentityMeta) => { if (!active) return; setSaved(next); setDraft(next); setMeta(nextMeta); setState({ kind: "ready" }); };
    if (demoMe) { const d = loadDemo(demoMe); start(d.draft, d.meta); return () => { active = false; }; }
    loadServer(schoolId)
      .then(({ identity, theme }) => start(draftFromDto(identity, theme), { schoolName: identity.schoolName, loginPath: identity.loginPath, logoUrl: identity.logoUrl }))
      .catch(e => { if (active) setState({ kind: "error", message: messageOf(e, "Identitas sekolah belum dapat dimuat.") }); });
    return () => { active = false; };
    // demoMe sengaja bukan dependensi (lihat komentar di atas); halaman di-remount saat peran/sekolah berganti.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demo, schoolId, needsSchool, attempt]);
  const reload = useCallback(() => { setState({ kind: "loading" }); setAttempt(n => n + 1); }, []);
  const load: EditorLoad = needsSchool ? { kind: "needs-school" } : state;
  return { load, saved, setSaved, draft, setDraft, meta, setMeta, reload };
}

/** Simpan berurutan: warna lalu identitas. Hasil sebagian dikembalikan agar pemanggil menyebut bagian yang gagal. */
async function persistServer(draft: IdentityDraft, saved: IdentityDraft, schoolId: string, schoolName: string): Promise<SaveOutcome> {
  let savedColors = false;
  try {
    if (colorsChanged(draft, saved)) {
      await api(scoped("/school/theme", schoolId), { method: "PUT", body: JSON.stringify({ ...draft.colors, preset: presetKeyOf(draft.colors) }) });
      savedColors = true;
    }
  } catch (e) { return { savedColors, savedIdentity: false, error: `Warna belum tersimpan: ${messageOf(e, "coba lagi")}` }; }
  try {
    if (identityChanged(draft, saved)) await api(scoped("/school/identity", schoolId), { method: "PUT", body: JSON.stringify(identityBody(draft, schoolName)) });
    return { savedColors, savedIdentity: true, error: null };
  } catch (e) {
    const prefix = savedColors ? "Warna tersimpan, tetapi identitas gagal disimpan" : "Identitas gagal disimpan";
    return { savedColors, savedIdentity: false, error: `${prefix}: ${messageOf(e, "coba lagi")}` };
  }
}

/** Isian tersimpan terbaru: hanya bagian yang benar-benar berhasil ditulis yang berpindah dari draf. */
function mergeSaved(saved: IdentityDraft, draft: IdentityDraft, outcome: SaveOutcome): IdentityDraft {
  const withColors = outcome.savedColors ? { ...saved, colors: draft.colors } : saved;
  return outcome.savedIdentity ? { ...draft, colors: withColors.colors } : withColors;
}

interface EditorState {
  readonly draft: IdentityDraft | null;
  readonly saved: IdentityDraft | null;
  readonly schoolName: string;
  readonly setSaved: Dispatch<SetStateAction<IdentityDraft | null>>;
  readonly setDraft: Dispatch<SetStateAction<IdentityDraft | null>>;
  readonly setMeta: Dispatch<SetStateAction<IdentityMeta | null>>;
}

/** Simpan, batalkan, dan kembalikan bawaan. */
function useSaveActions(s: EditorState, canSave: boolean) {
  const { demo, schoolId, toast, reloadMe, saveDemoTheme } = useHub();
  const { draft, saved, schoolName, setSaved, setDraft } = s;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const change = useCallback((patch: Partial<IdentityDraft>) => { setError(""); setDraft(d => (d ? { ...d, ...patch } : d)); }, [setDraft]);
  const cancel = useCallback(() => { setError(""); setDraft(saved); }, [saved, setDraft]);
  const save = useCallback(async () => {
    if (!draft || !saved || !canSave) return;
    setBusy(true); setError("");
    try {
      if (demo) {
        if (colorsChanged(draft, saved)) saveDemoTheme(draft.colors);
        setSaved(draft);
        toast(identityChanged(draft, saved) ? "Warna demo diterapkan untuk sesi ini. Mode demo: nama, logo, bentuk, kepadatan, dan huruf hanya dipratinjau." : "Warna demo diterapkan untuk sesi ini.");
        return;
      }
      const outcome = await persistServer(draft, saved, schoolId, schoolName);
      setSaved(mergeSaved(saved, draft, outcome));
      if (outcome.error) { setError(outcome.error); return; }
      await reloadMe();
      toast("Identitas sekolah disimpan. Semua admin dan siswa melihat tampilan baru.");
    } finally { setBusy(false); }
  }, [draft, saved, canSave, demo, saveDemoTheme, setSaved, toast, schoolId, schoolName, reloadMe]);
  const resetDefaults = useCallback(async () => {
    setBusy(true); setError("");
    const defaults = draftFromDto(resolveIdentity(resetBody(), schoolName), DEFAULT_THEME);
    try {
      if (demo) saveDemoTheme(null);
      else {
        await api(scoped("/school/theme", schoolId), { method: "DELETE" });
        await api(scoped("/school/identity", schoolId), { method: "PUT", body: JSON.stringify(resetBody()) });
        await reloadMe();
      }
      setSaved(defaults); setDraft(defaults);
      toast("Tampilan sekolah dikembalikan ke bawaan studenthub.id.");
    } catch (e) { setError(messageOf(e, "Tampilan belum dapat dikembalikan ke bawaan.")); }
    finally { setBusy(false); }
  }, [schoolName, demo, saveDemoTheme, schoolId, reloadMe, setSaved, setDraft, toast]);
  return { busy, error, change, cancel, save, resetDefaults };
}

/** Unggah/hapus logo: langsung ke endpoint sendiri (tidak menunggu "Simpan identitas"). Demo hanya pratinjau lokal. */
function useLogoActions(setMeta: Dispatch<SetStateAction<IdentityMeta | null>>) {
  const { demo, schoolId, toast, reloadMe } = useHub();
  const [logoBusy, setLogoBusy] = useState(false);
  const [logoError, setLogoError] = useState("");
  const applyLogo = useCallback((logoUrl: string | null) => {
    setMeta(m => {
      if (m?.logoUrl?.startsWith("blob:")) URL.revokeObjectURL(m.logoUrl);
      return m ? { ...m, logoUrl } : m;
    });
  }, [setMeta]);
  const run = useCallback(async (task: () => Promise<void>, fallback: string) => {
    setLogoBusy(true); setLogoError("");
    try { await task(); } catch (e) { setLogoError(messageOf(e, fallback)); } finally { setLogoBusy(false); }
  }, []);
  const uploadLogo = useCallback(async (file: File) => {
    const problem = logoFileProblem(file);
    if (problem) { setLogoError(problem); return; }
    await run(async () => {
      if (demo) { applyLogo(URL.createObjectURL(file)); toast("Mode demo: logo hanya dipratinjau."); return; }
      const form = new FormData();
      form.append("file", file);
      const result = await api(scoped("/school/identity/logo", schoolId), { method: "POST", body: form });
      applyLogo((result.data as SchoolIdentityDto).logoUrl);
      toast("Logo sekolah diperbarui.");
      await reloadMe();
    }, "Logo belum dapat diunggah. Coba lagi.");
  }, [run, demo, applyLogo, toast, schoolId, reloadMe]);
  const removeLogo = useCallback(async () => {
    await run(async () => {
      if (demo) { applyLogo(null); toast("Mode demo: logo hanya dipratinjau."); return; }
      await api(scoped("/school/identity/logo", schoolId), { method: "DELETE" });
      applyLogo(null);
      toast("Logo sekolah dihapus.");
      await reloadMe();
    }, "Logo belum dapat dihapus. Coba lagi.");
  }, [run, demo, applyLogo, toast, schoolId, reloadMe]);
  return { logoBusy, logoError, uploadLogo, removeLogo };
}

export interface IdentityEditor {
  readonly load: EditorLoad;
  readonly reload: () => void;
  readonly draft: IdentityDraft | null;
  readonly meta: IdentityMeta | null;
  readonly canEdit: boolean;
  readonly dirty: boolean;
  readonly busy: boolean;
  readonly error: string;
  readonly fieldErrors: IdentityFieldErrors;
  readonly canSave: boolean;
  readonly logoBusy: boolean;
  readonly logoError: string;
  readonly change: (patch: Partial<IdentityDraft>) => void;
  readonly cancel: () => void;
  readonly save: () => Promise<void>;
  readonly resetDefaults: () => Promise<void>;
  readonly uploadLogo: (file: File) => Promise<void>;
  readonly removeLogo: () => Promise<void>;
}

export function useIdentityEditor(): IdentityEditor {
  const { me, demo } = useHub();
  const data = useEditorData();
  const { saved, draft, meta, setSaved, setDraft, setMeta } = data;
  const schoolName = meta?.schoolName ?? "";
  const canEdit = demo || (me.permissions.includes("schools.identity.update") && me.permissions.includes("schools.theme.update"));
  const dirty = Boolean(draft && saved && (colorsChanged(draft, saved) || identityChanged(draft, saved)));
  const fieldErrors = useMemo(() => (draft ? identityFieldErrors(draft, schoolName) : {}), [draft, schoolName]);
  const saving = useSaveActions({ draft, saved, schoolName, setSaved, setDraft, setMeta }, canEdit && dirty && Object.keys(fieldErrors).length === 0);
  const logo = useLogoActions(setMeta);
  const canSave = canEdit && dirty && !saving.busy && Object.keys(fieldErrors).length === 0;
  return { load: data.load, reload: data.reload, draft, meta, canEdit, dirty, fieldErrors, canSave, ...saving, ...logo };
}
