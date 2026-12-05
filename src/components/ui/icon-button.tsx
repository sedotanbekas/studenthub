"use client";
import type { ButtonHTMLAttributes } from "react";
import { cx } from "./cx";
import { Icon } from "./icon";
import type { IconName } from "./icon-paths";

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "aria-label"> {
  /** WAJIB: dipakai sebagai aria-label & title. */
  readonly label: string;
  readonly icon: IconName;
  readonly size?: "md" | "sm";
  /** Titik "belum dibaca". */
  readonly dot?: boolean;
}

export function IconButton({ label, icon, size = "md", dot, className, ...rest }: IconButtonProps) {
  return <button type="button" {...rest} className={cx("icon-button", size === "sm" && "is-sm", className)} aria-label={label} title={label}>
    <Icon name={icon} size={size === "sm" ? 18 : 20} />{dot && <i className="badge-dot" aria-hidden="true" />}
  </button>;
}
