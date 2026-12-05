import { initials } from "@/lib/frontend/format";
import { cx } from "./cx";

export interface AvatarProps {
  readonly name: string;
  readonly size?: "sm" | "md" | "lg";
  readonly tone?: "default" | "light";
}

export type LogoSize = 32 | 48 | 64 | 96 | 128;

export interface SchoolLogoProps {
  readonly name: string;
  readonly logoUrl: string | null;
  /** Teks monogram (monogram(name) dari identity-rules, dihitung pemanggil). */
  readonly fallback: string;
  readonly size?: LogoSize;
  /** Bawaan "" (dekoratif; nama sekolah tampil di sebelahnya). */
  readonly alt?: string;
}

const LOGO_STEPS = [{ max: 64, size: 128 }, { max: 128, size: 256 }] as const;

/** Tambah `size=` (128 untuk ≤64px, 256 untuk ≤128px, selain itu 512) pada URL logo publik. */
export function logoSrc(logoUrl: string, px: number): string {
  const size = LOGO_STEPS.find(step => px <= step.max)?.size ?? 512;
  return `${logoUrl}${logoUrl.includes("?") ? "&" : "?"}size=${size}`;
}

export function Avatar({ name, size = "md", tone = "default" }: AvatarProps) {
  return <span className={cx("avatar", size === "sm" && "small", size === "lg" && "large", tone === "light" && "light")} aria-hidden="true">{initials(name)}</span>;
}

export function SchoolLogo({ logoUrl, fallback, size = 48, alt = "" }: SchoolLogoProps) {
  // Logo publik sudah dikecilkan server (parameter size) dan dicache immutable: next/image tidak diperlukan.
  // eslint-disable-next-line @next/next/no-img-element
  if (logoUrl) return <img className="school-logo" src={logoSrc(logoUrl, size)} width={size} height={size} alt={alt} decoding="async" />;
  return <span className="school-logo monogram" data-size={size} aria-hidden="true">{fallback}</span>;
}
