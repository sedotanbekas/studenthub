import type { CSSProperties } from "react";
import { Icon as UiIcon } from "@/components/ui/icon";
import { asIconName } from "@/components/ui/icon-paths";

/**
 * Pembungkus lama: menerima nama bebas (string) dan jatuh ke "report" bila tak dikenal. Kode baru wajib memakai
 * `@/components/ui/icon` (bertipe).
 */
export function Icon({ name, ...rest }: { name: string; size?: number; style?: CSSProperties }) {
  return <UiIcon name={asIconName(name)} {...rest} />;
}
/**
 * Logo aplikasi: bawaan tanda "S + toga" (docs/brand/studenthub-logo.jpg -> scripts/brand-assets.mjs) + tulisan
 * "Student" & "Hub"; nama & logo bisa diganti super admin (Pengaturan aplikasi) -> branding.tsx.
 */
export { Brand, BrandMark } from "./branding";
