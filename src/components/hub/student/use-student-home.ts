"use client";
import { useCallback, useEffect, useState } from "react";
import type { TodayDto } from "@/lib/attendance/student-schemas";
import { api, ApiError } from "@/lib/frontend/api";
import { todayHeadline, type Headline } from "@/lib/frontend/attendance";
import { demoRows, demoTodayFor } from "@/lib/frontend/demo";
import { demoPersonaForUser } from "@/lib/frontend/demo-personas";
import type { Row } from "@/lib/frontend/types";
import { useHub } from "../context";

/** Status hari ini bila server tidak bisa dihubungi: tanpa tombol, hanya arahan membuka dari HP. */
const OFFLINE_HEADLINE: Headline = { tone: "neutral", title: "Absen lewat HP", note: "Buka studenthub.id dari HP untuk absen." };

export interface StudentHomeData {
  readonly className: string | null;
  readonly today: TodayDto | null;
  readonly headline: Headline | null;
  readonly news: Row[] | null;
  /** Pesan galat memuat status hari ini (selain "hanya lewat HP"); null = tidak ada galat. */
  readonly todayError: string | null;
  readonly newsError: string | null;
  readonly retry: () => void;
}

const TODAY_ERROR = "Status absen hari ini belum berhasil dimuat.";
const NEWS_ERROR = "Kabar terbaru belum berhasil dimuat.";

/** Data beranda siswa: profil (kelas), status hari ini, dan 3 kabar terbaru. Tanpa panggilan API baru. */
export function useStudentHome(): StudentHomeData {
  const { demo, me } = useHub();
  const [className, setClassName] = useState<string | null>(null);
  const [today, setToday] = useState<TodayDto | null>(null);
  const [headline, setHeadline] = useState<Headline | null>(null);
  const [news, setNews] = useState<Row[] | null>(null);
  const [todayError, setTodayError] = useState<string | null>(null);
  const [newsError, setNewsError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    if (demo) {
      Promise.resolve().then(() => {
        if (!active) return;
        const persona = demoPersonaForUser(me.user.id);
        const demoToday = demoTodayFor(persona?.key ?? "STUDENT");
        setClassName(persona?.className ?? null); setToday(demoToday); setHeadline(todayHeadline(demoToday));
        setNews((demoRows("/notifications", persona) as Row[]).slice(0, 3));
      });
      return () => { active = false; };
    }
    api("/student/profile").then(r => { if (active) setClassName((r.data as { className: string | null }).className); }).catch(() => {});
    api("/student/attendance/today").then(r => { if (active) { const data = r.data as TodayDto; setToday(data); setHeadline(todayHeadline(data)); } })
      .catch((e: unknown) => {
        if (!active) return;
        if (e instanceof ApiError && e.code === "CHECKIN_MOBILE_ONLY") setHeadline(OFFLINE_HEADLINE);
        else setTodayError(TODAY_ERROR);
      });
    api("/notifications?limit=3").then(r => { if (active) setNews(r.data as Row[]); }).catch(() => { if (active) setNewsError(NEWS_ERROR); });
    return () => { active = false; };
  }, [demo, me.user.id, attempt]);
  const retry = useCallback(() => { setTodayError(null); setNewsError(null); setNews(null); setAttempt(n => n + 1); }, []);
  return { className, today, headline, news, todayError, newsError, retry };
}
