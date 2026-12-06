"use client";
import "@/styles/pages/dashboard.css";
import { useHub } from "./context";
import { AdminHome } from "./homes/admin-home";
import { PlatformHome } from "./homes/platform-home";
import { RegionHome } from "./homes/region-home";
import { SponsorHome } from "./sponsor/sponsor-home";

/** Penunjuk beranda per peran non-siswa (spesifikasi 06-ui-ux §7): setiap peran punya beranda sendiri di `homes/`. */
export function Dashboard() {
  const { me } = useHub();
  switch (me.user.role) {
    case "SPONSOR": return <SponsorHome />;
    case "SUPER_ADMIN": return <PlatformHome />;
    case "REGION_ADMIN": return <RegionHome />;
    default: return <AdminHome />;
  }
}
