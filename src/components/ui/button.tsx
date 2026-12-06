"use client";
import type { ButtonHTMLAttributes, ComponentProps, ReactNode } from "react";
import { HubLink } from "@/components/hub/hub-link";
import { cx } from "./cx";
import { Icon } from "./icon";
import type { IconName } from "./icon-paths";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "danger-outline";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
  readonly icon?: IconName;
  readonly iconEnd?: IconName;
  /** disabled + aria-busy + spinner + busyLabel. */
  readonly busy?: boolean;
  readonly busyLabel?: string;
  readonly block?: boolean;
  /** Toggle: class selected-button + aria-pressed. */
  readonly selected?: boolean;
  readonly children: ReactNode;
}

export interface LinkButtonProps extends Omit<ComponentProps<typeof HubLink>, "className" | "children"> {
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
  readonly icon?: IconName;
  readonly iconEnd?: IconName;
  readonly block?: boolean;
  readonly external?: boolean;
  readonly className?: string;
  readonly children: ReactNode;
}

const iconSize = (size: ButtonSize): number => (size === "sm" ? 16 : 18);

function buttonClass(variant: ButtonVariant, size: ButtonSize, block: boolean | undefined, selected: boolean | undefined, className: string | undefined): string {
  return cx("button", variant, size === "sm" && "small-button", size === "lg" && "large", block && "block", selected && "selected-button", className);
}

export function Button({ variant = "secondary", size = "md", icon, iconEnd, busy, busyLabel = "Memproses…", block, selected, className, type, disabled, children, ...rest }: ButtonProps) {
  return <button {...rest} type={type ?? "button"} className={buttonClass(variant, size, block, selected, className)} disabled={disabled || busy} aria-busy={busy || undefined} aria-pressed={selected ?? undefined}>
    {busy ? <><span className="spinner" aria-hidden="true" />{busyLabel}</> : <>
      {icon && <Icon name={icon} size={iconSize(size)} />}{children}{iconEnd && <Icon name={iconEnd} size={iconSize(size)} />}
    </>}
  </button>;
}

export function LinkButton({ variant = "secondary", size = "md", icon, iconEnd, block, external, className, children, ...rest }: LinkButtonProps) {
  const external_ = external ? { target: "_blank", rel: "noreferrer" } : {};
  return <HubLink {...rest} {...external_} className={buttonClass(variant, size, block, undefined, className)}>
    {icon && <Icon name={icon} size={iconSize(size)} />}{children}{iconEnd && <Icon name={iconEnd} size={iconSize(size)} />}
  </HubLink>;
}
