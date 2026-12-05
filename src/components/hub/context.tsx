"use client";
import { createContext, useContext } from "react";
import type { LogoutReason } from "@/lib/frontend/identity-confirm-rules";
import type { Identity } from "@/lib/frontend/types";
import type { SchoolThemeColors } from "@/lib/schools/theme-rules";
import type { SchoolRef } from "./shell/school-ref";

/** Sekolah terpilih (super admin / admin Pemda); `name` kosong bila hanya id yang diketahui (nilai lama). */
export type { SchoolRef };
export interface HubContextValue {
  me: Identity; demo: boolean;
  school: SchoolRef | null; setSchool: (ref: SchoolRef | null) => void;
  /** Kompatibel: `setSchoolId(id)` = `setSchool(id ? { id, name: "" } : null)`. */
  schoolId: string; setSchoolId: (schoolId: string) => void;
  toast: (text: string) => void; reloadMe: () => Promise<void>; logout: (reason?: LogoutReason) => Promise<void>; saveDemoTheme: (theme: SchoolThemeColors | null) => void;
}
export const HubContext = createContext<HubContextValue | null>(null);
export function useHub() { const value = useContext(HubContext); if (!value) throw new Error("Hub provider diperlukan."); return value; }
