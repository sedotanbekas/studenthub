import { cx } from "./cx";
import { SchoolLogo } from "./avatar";

export interface IdentityStripProps {
  readonly name: string;
  readonly logoUrl: string | null;
  readonly fallback: string;
  readonly caption?: string;
  readonly size?: "sm" | "md";
}

export function IdentityStrip({ name, logoUrl, fallback, caption, size = "md" }: IdentityStripProps) {
  return <div className={cx("identity-strip", size === "sm" && "is-sm")}>
    <SchoolLogo name={name} logoUrl={logoUrl} fallback={fallback} size={size === "sm" ? 32 : 48} />
    <span><strong>{name}</strong>{caption && <small>{caption}</small>}</span>
  </div>;
}
