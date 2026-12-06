"use client";
import "@/styles/pages/account.css";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { cx } from "@/components/ui/cx";
import { Icon } from "@/components/ui/icon";
import { asIconName } from "@/components/ui/icon-paths";

/** Kartu tugas/pengaturan akun (Keamanan akun, pilihan notifikasi N2): ikon + judul + pesan, isi tepat di bawahnya. */
export const DEMO_MESSAGE = "Mode demo digunakan untuk menjelajahi formulir. Keluar dari demo dan masuk dengan akun untuk menyimpan data.";

interface CardProps { icon: string; title: string; text: ReactNode; task?: boolean; action?: ReactNode; children?: ReactNode }

export function SecurityCard({ icon, title, text, task = false, action, children }: CardProps) {
  const heading = <><span className="security-icon"><Icon name={asIconName(icon)} size={22} /></span>{title}</>;
  return <Card className={cx("security-card", task && "is-task")} title={heading} description={text}>{action}{children}</Card>;
}
