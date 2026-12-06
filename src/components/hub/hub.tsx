"use client";
import { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Toast } from "@/components/ui/toast";
import { isKnownSection, isRestricted, resolveSection, sectionAllowed, sectionFromPath } from "@/lib/frontend/modules";
import { navGroupsFor } from "@/lib/frontend/nav-rules";
import { applyAppearance } from "@/lib/frontend/theme";
import { resolveTheme } from "@/lib/schools/theme-rules";
import { APPEARANCE_STORAGE_KEY, buildAppearance, resolveIdentity, serializeAppearance } from "@/lib/schools/identity-rules";
import { demoAllowed, type AppEnv } from "@/lib/frontend/app-env";
import { demoUnreadCount } from "@/lib/frontend/demo";
import { isSchoolLoginPath } from "@/lib/frontend/login-rules";
import { demoPersonaForUser } from "@/lib/frontend/demo-personas";
import type { SessionHint } from "@/lib/frontend/session-hint";
import type { Identity } from "@/lib/frontend/types";
import { unreadBadge } from "@/lib/frontend/unread-badge";
import { HubContext } from "./context";
import { GuestContext, type GuestContextValue } from "./guest-context";
import { ImpersonationBanner, endImpersonation } from "./impersonation-banner";
import { Brand } from "./icon";
import { Login } from "./login";
import { cancelPageSlide, playPageSlide } from "./page-slide";
import { forgetScrollPositions, restoreScroll } from "./scroll-memory";
import { loadSections, useSections } from "./sections";
import { DemoBanner } from "./shell/demo-banner";
import { SchoolSwitcherHost } from "./shell/school-switcher";
import { Sidebar } from "./shell/sidebar";
import { TabBar } from "./shell/tab-bar";
import { Topbar } from "./shell/topbar";
import { useMenuSearch } from "./shell/use-menu-search";
import { useHubSession, type HubSession } from "./use-session";
import { WebPushBridge, WebPushPrompt } from "./web-push";
import { InstallSheet } from "./install";
import { currentDevice, registerAppWorker } from "@/lib/frontend/app-worker";
import { useSplash } from "./use-splash";

// "Cari menu" dimuat malas saat pertama dibuka (bukan bagian bundel awal).
const MenuSearch = lazy(() => import("./shell/menu-search"));

/**
 * Kerangka hub yang BERTAHAN antarhalaman (dipasang di app/(shell)/layout.tsx): sesi, tampilan sekolah,
 * sidebar/topbar/tab bar. Isi halaman (children) berganti per bagian dengan transisi di page.tsx.
 */

/** Badge notifikasi: satu poller bersama (unread-badge.ts, N1); demo = angka data contoh, tanpa jaringan. */
function useUnreadBadge(me: Identity | null, demo: boolean): number {
  const live = useSyncExternalStore(unreadBadge.subscribe, unreadBadge.getSnapshot, () => 0);
  const userId = me?.user.id;
  const role = me?.user.role;
  const restricted = me ? isRestricted(me) : true;
  useEffect(() => {
    if (!userId || !role || demo || restricted) { unreadBadge.stop(); return; }
    unreadBadge.start({ userId, role });
    return () => unreadBadge.stop();
  }, [userId, role, demo, restricted]);
  return demo ? demoUnreadCount(userId ? demoPersonaForUser(userId) : undefined) : live;
}

/**
 * Tampilan sekolah milik identitas aktif (warna, bentuk, kepadatan, huruf, logo) — keluar/ganti akun -> bawaan.
 * Berjalan setelah sesi diputuskan (`ready`): saat "Memuat…" cache yang sudah diterapkan appearanceBoot tidak disentuh.
 * Cache localStorage ditulis untuk akun sungguhan (demo tidak menulis cache). Tamu menghapusnya, kecuali di halaman masuk
 * sekolah /s/<npsn> yang justru menulisnya (school-login.tsx) agar setelah masuk tampilan sekolah langsung berlaku.
 */
function useAppearance(me: Identity | null, demo: boolean, ready: boolean, onSchoolPage: boolean) {
  const school = me?.school ?? null;
  useLayoutEffect(() => {
    if (!ready) return;
    const appearance = school ? buildAppearance({ colors: resolveTheme(school.theme), identity: school.identity ?? resolveIdentity(null, school.name), logoUrl: school.identity?.logoUrl ?? null, loginPath: school.loginPath ?? null }) : null;
    applyAppearance(appearance);
    if (demo) return;
    try {
      if (appearance) localStorage.setItem(APPEARANCE_STORAGE_KEY, serializeAppearance(appearance));
      else if (!onSchoolPage) localStorage.removeItem(APPEARANCE_STORAGE_KEY); // halaman masuk sekolah (/s) menulis cache-nya sendiri
    } catch { /* penyimpanan diblokir: tampilan tetap diterapkan, hanya tanpa cache */ }
  }, [school, demo, ready, onSchoolPage]);
}

/** Halaman masuk sekolah (/s/...): tamu melihatnya di dalam kerangka; yang sudah punya sesi dialihkan ke /hub. */
const isSchoolPage = (pathname: string): boolean => pathname === "/s" || pathname.startsWith("/s/");

function useSchoolLoginBounce(me: Identity | null, pathname: string): boolean {
  const router = useRouter();
  const bounce = Boolean(me) && isSchoolLoginPath(pathname);
  useLayoutEffect(() => { if (bounce) { cancelPageSlide(); router.replace("/hub", { scroll: false }); } }, [bounce, router]);
  return bounce;
}

/** Bagian milik peran lain (mis. lewat tombol kembali setelah ganti akun) -> alihkan ke beranda. */
function useSectionGuard(me: Identity | null, section: string) {
  const router = useRouter();
  const forbidden = Boolean(me && !isRestricted(me) && isKnownSection(section) && !sectionAllowed(me.user.role, section, me.permissions));
  useEffect(() => { if (forbidden) { cancelPageSlide(); router.replace("/hub", { scroll: false }); } }, [forbidden, router]);
}

/**
 * Laci navigasi HP: fokus pindah ke laci (sidebar.tsx), Escape menutup, fokus kembali ke tombol pembuka setelah
 * laci tertutup dan tak terlihat lagi. Pindah halaman (mis. "Buang perubahan") ikut menutup laci.
 */
function useDrawer(pathname: string) {
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLElement | null>(null);
  const restore = useRef(false);
  const openRef = useRef(false);
  const pending = useRef<(() => void) | null>(null);
  useLayoutEffect(() => { openRef.current = open; }, [open]);
  const show = useCallback(() => { opener.current = document.activeElement as HTMLElement | null; setOpen(true); }, []);
  const hide = useCallback((restoreFocus = true) => { restore.current = restoreFocus; setOpen(false); }, []);
  /** Pemicu dialog di dalam laci (Cari menu, Pilih sekolah): tutup laci, kembalikan fokus ke tombol pembuka, BARU jalankan aksi — dialog lalu mengembalikan fokus ke tombol pembuka, bukan pemicu yang tersembunyi. */
  const handoff = useCallback((action: () => void) => {
    if (!openRef.current) { action(); return; }
    pending.current = action;
    restore.current = true;
    setOpen(false);
  }, []);
  useEffect(() => {
    if (open) return;
    if (restore.current) { restore.current = false; opener.current?.focus(); }
    const action = pending.current;
    pending.current = null;
    action?.();
  }, [open]);
  const lastPath = useRef(pathname);
  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    if (openRef.current) hide(false);
  }, [pathname, hide]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") hide(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, hide]);
  return { open, show, hide, handoff };
}

/**
 * Service worker (push + halaman offline) didaftarkan untuk akun yang masuk dan aplikasi terpasang; tamu di tab
 * browser (halaman masuk, target PageSpeed) tidak mendaftarkannya.
 */
function useAppWorker(signedIn: boolean) {
  useEffect(() => { if (signedIn || currentDevice().standalone) void registerAppWorker(); }, [signedIn]);
}

/** Modul isi bagian (sections.ts) dimuat begitu ada identitas; halaman aplikasi menunggu modul itu. */
function useSectionsFor(me: Identity | null) {
  const state = useSections();
  const signedIn = Boolean(me);
  useEffect(() => { if (signedIn) void loadSections(); }, [signedIn]);
  return { ready: !me || state.sections !== null, failed: Boolean(me) && state.failed };
}

interface SignedInProps {
  readonly me: Identity;
  readonly env: AppEnv | null;
  readonly session: HubSession;
  readonly section: string;
  readonly unread: number;
  readonly drawer: ReturnType<typeof useDrawer>;
  readonly search: ReturnType<typeof useMenuSearch>;
  readonly children: ReactNode;
}

/** Judul topbar di beranda: nama singkat sekolah untuk peran bersekolah, selain itu "Beranda". */
function homeTitle(me: Identity): string {
  const { school } = me;
  if (!school || (me.user.role !== "SCHOOL_ADMIN" && me.user.role !== "STUDENT")) return "Beranda";
  return (school.identity ?? resolveIdentity(null, school.name)).shortName;
}

function SignedInShell({ me, env, session, section, unread, drawer, search, children }: SignedInProps) {
  const { demo, school, notice } = session;
  const restricted = isRestricted(me);
  const { home, module: current } = resolveSection(me.user.role, restricted, section, me.permissions);
  const permissionKey = me.permissions.join(",");
  const groups = useMemo(() => navGroupsFor(me.user.role, permissionKey ? permissionKey.split(",") : [], { schoolSelected: Boolean(school), demo }), [me.user.role, permissionKey, school, demo]);
  const value = { me, demo, school, setSchool: session.setSchool, schoolId: session.schoolId, setSchoolId: session.setSchoolId, toast: session.setNotice, reloadMe: session.reloadMe, logout: session.logout, saveDemoTheme: session.saveDemoTheme };
  const sidebarOpen = drawer.open;
  return <HubContext.Provider value={value}><div className="app-shell">
    {sidebarOpen && <button className="sidebar-overlay" aria-label="Tutup navigasi" onClick={() => drawer.hide()} />}
    {/* "Masuk sebagai": Keluar = kembali ke akun super admin (sesi super admin disimpan proxy web). */}
    <Sidebar me={me} env={env} groups={groups} currentKey={home || !current ? "dashboard" : current.key} unread={unread} open={sidebarOpen} demo={demo} school={school}
      onNavigate={() => drawer.hide(false)} onOverlay={drawer.handoff} onSearch={search.show} onLogout={me.impersonation ? endImpersonation : session.logout} />
    <div className="main-shell" inert={sidebarOpen}><Topbar key={me.user.id} title={current?.title ?? homeTitle(me)} home={home || restricted} unread={unread} me={me} env={env} onMenu={drawer.show} onSearch={search.show} />
      {/* .hub-view = seluruh isi yang ikut tergulir, digeser utuh saat pindah halaman (page-slide.ts). */}
      <main id="main-content" className="page-content"><div className="hub-view">{me.impersonation && <ImpersonationBanner me={me} />}{demo && <DemoBanner me={me} onPersona={session.switchPersona} onExit={session.logout} />}
        {/* Akun terbatas: pesan + formulir/tombolnya tampil bersama di kartu tugas halaman Keamanan akun (security-panel.tsx). */}
        {children}
      </div></main></div>
    <TabBar me={me} section={restricted ? "security" : section} menuOpen={sidebarOpen} inert={sidebarOpen} onMenu={drawer.show} />
    {/* Pengalih sekolah: satu dialog untuk seluruh kerangka (bukan di dalam laci). */}
    {(me.user.role === "SUPER_ADMIN" || me.user.role === "REGION_ADMIN") && <SchoolSwitcherHost role={me.user.role} />}
    {search.open && <Suspense fallback={null}><MenuSearch groups={groups} onClose={search.hide} /></Suspense>}
    {/* Notifikasi HP mengikat browser ke sesi: tidak pada sesi "Masuk sebagai" (ditolak server IMPERSONATION_FORBIDDEN). */}
    {!me.impersonation && <WebPushBridge key={me.user.id} me={me} demo={demo} />}
    {/* Satu lembar ajakan per kunjungan: Pasang aplikasi dulu (HP belum memasang), selain itu Aktifkan notifikasi. */}
    {!me.impersonation && <InstallSheet key={`install-${me.user.id}`} demo={demo} restricted={restricted} home={home && !sidebarOpen} toast={session.setNotice}
      fallback={<WebPushPrompt key={`push-${me.user.id}`} me={me} demo={demo} home={home && !sidebarOpen} toast={session.setNotice} />} />}
    {notice && <Toast message={notice} />}
  </div></HubContext.Provider>;
}

export function HubShell({ hint, env, children }: { hint: SessionHint; env: AppEnv | null; children: ReactNode }) {
  const session = useHubSession(hint, demoAllowed(env));
  const { me, demo, notice } = session;
  const sections = useSectionsFor(me);
  const pathname = usePathname();
  const section = sectionFromPath(pathname);
  // Akun/peran berganti: lupakan posisi gulir akun sebelumnya (sebelum halaman berikutnya dipulihkan).
  const userId = me?.user.id;
  useLayoutEffect(() => { forgetScrollPositions(); }, [userId]);
  // Halaman baru sudah di DOM tetapi belum dilukis: pulihkan posisi gulir terakhirnya, lalu jalankan
  // geser dari tangkapan halaman lama (potongan hantu dihitung dari posisi yang sudah dipulihkan).
  useLayoutEffect(() => { restoreScroll(pathname); playPageSlide(pathname); }, [pathname]);
  // Splash + halaman terakhir yang dilanjutkan (setelah forgetScrollPositions di atas).
  const resuming = useSplash(me, demo, session.ready && sections.ready, pathname);
  const drawer = useDrawer(pathname);
  const search = useMenuSearch(Boolean(me));
  const unread = useUnreadBadge(me, demo);
  const schoolPage = isSchoolPage(pathname);
  const bounce = useSchoolLoginBounce(me, pathname);
  useAppearance(me, demo, session.ready, schoolPage);
  useSectionGuard(me, section);
  useAppWorker(Boolean(me));
  const toast = notice ? <Toast message={notice} /> : null;
  const guest = useMemo<GuestContextValue>(() => ({ env, notice: session.loginNotice, onLogin: session.login, onDemo: session.startDemo }), [env, session.loginNotice, session.login, session.startDemo]);
  if (sections.failed) return <main className="standalone"><Brand /><p>Halaman gagal dimuat. Periksa koneksi internet lalu coba lagi.</p><Button variant="primary" onClick={() => void loadSections()}>Coba lagi</Button></main>;
  if (!session.ready || resuming || !sections.ready) return <main className="standalone"><Brand /><div className="loader" /><p>Memuat…</p></main>;
  // Suspense: halaman masuk (HTML server) dihidrasi bertahap setelah kerangka, bukan dalam satu long task (TBT).
  if (!me) return <><Suspense fallback={null}>{schoolPage ? <GuestContext.Provider value={guest}>{children}</GuestContext.Provider> : <Login env={env} notice={session.loginNotice} onLogin={session.login} onDemo={session.startDemo} />}</Suspense>{toast}</>;
  return <SignedInShell me={me} env={env} session={session} section={section} unread={unread} drawer={drawer} search={search}>{bounce ? null : children}</SignedInShell>;
}
