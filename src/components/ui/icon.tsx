import type { CSSProperties } from "react";
import { ICON_PATHS, type IconName } from "./icon-paths";

export interface IconProps {
  readonly name: IconName;
  readonly size?: number;
  readonly label?: string;
  readonly className?: string;
  readonly style?: CSSProperties;
}

/** Ikon SVG bertipe. Tanpa `label` = dekoratif (aria-hidden); dengan `label` = gambar bernama. */
export function Icon({ name, size = 20, label, className, style }: IconProps) {
  const a11y = label ? { role: "img", "aria-label": label } : { "aria-hidden": "true" as const };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} style={style} {...a11y}><path d={ICON_PATHS[name]} /></svg>;
}
