"use client";
import type { ReactNode } from "react";
import { Button } from "./button";
import { cx } from "./cx";
import { Icon } from "./icon";
import type { IconName } from "./icon-paths";

export interface EmptyStateProps {
  readonly icon?: IconName;
  readonly title: string;
  readonly text?: string;
  readonly action?: ReactNode;
  readonly size?: "page" | "panel";
}

export interface ErrorStateProps {
  readonly message: string;
  readonly title?: string;
  readonly onRetry?: () => void;
  readonly retryLabel?: string;
  readonly size?: "page" | "inline";
  readonly className?: string;
}

export interface SkeletonProps {
  readonly lines?: number;
  readonly block?: boolean;
  /** Dengan label = role=status; tanpa label = aria-hidden. */
  readonly label?: string;
}

export function EmptyState({ icon = "report", title, text, action, size = "page" }: EmptyStateProps) {
  if (size === "panel") return <div className="sc-empty"><span className="empty-icon"><Icon name={icon} size={24} /></span><p>{title}</p>{action}</div>;
  return <div className="empty-state"><span className="empty-icon"><Icon name={icon} size={28} /></span><h3>{title}</h3>{text && <p>{text}</p>}{action}</div>;
}

export function ErrorState({ message, title, onRetry, retryLabel, size = "inline", className }: ErrorStateProps) {
  if (size === "page") {
    return <div className="empty-state"><span className="empty-icon"><Icon name="refresh" size={28} /></span><h3>{title ?? "Data belum berhasil dimuat"}</h3><p role="alert">{message}</p>{onRetry && <Button onClick={onRetry}>{retryLabel ?? "Coba lagi"}</Button>}</div>;
  }
  return <div className={cx("error-message", className)} role="alert"><span>{message}</span>{onRetry && <button type="button" className="text-button" onClick={onRetry}>{retryLabel ?? "Coba lagi"}</button>}</div>;
}

export function Skeleton({ lines = 3, block, label }: SkeletonProps) {
  const a11y = label ? { role: "status", "aria-label": label } : { "aria-hidden": true as const };
  return <div className="sc-skeleton" {...a11y}>
    {block && <div className="skeleton sc-skeleton-block" />}
    {Array.from({ length: lines }, (_, i) => <div key={i} className="skeleton" />)}
  </div>;
}
