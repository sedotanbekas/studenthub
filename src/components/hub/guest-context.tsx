"use client";
import { createContext, useContext } from "react";
import type { AppEnv } from "@/lib/frontend/app-env";
import type { LoginNotice } from "@/lib/frontend/identity-confirm-rules";

/** Yang dibutuhkan halaman masuk tamu (`/hub` dan `/s/<npsn>`) dari kerangka: lingkungan, catatan, dan aksi sesi. */
export interface GuestContextValue {
  readonly env: AppEnv | null;
  readonly notice: LoginNotice | null;
  readonly onLogin: (covered: Promise<void>) => Promise<void>;
  readonly onDemo: (personaKey: string, covered: Promise<void>) => void;
}

export const GuestContext = createContext<GuestContextValue | null>(null);

export function useGuest(): GuestContextValue {
  const value = useContext(GuestContext);
  if (!value) throw new Error("GuestContext diperlukan.");
  return value;
}
