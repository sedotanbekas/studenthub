"use client";
import { useId, type ReactNode } from "react";
import { cx } from "./cx";

export interface CardProps {
  readonly as?: "section" | "div" | "article";
  readonly title?: ReactNode;
  readonly level?: 2 | 3;
  readonly description?: ReactNode;
  readonly actions?: ReactNode;
  readonly className?: string;
  readonly children: ReactNode;
}

export function Card({ as: Tag = "section", title, level = 2, description, actions, className, children }: CardProps) {
  const id = useId();
  const Heading = level === 3 ? "h3" : "h2";
  return <Tag className={cx("panel", className)} aria-labelledby={title ? id : undefined}>
    {title && <div className="panel-heading"><div><Heading id={id}>{title}</Heading>{description && <p>{description}</p>}</div>{actions}</div>}
    {children}
  </Tag>;
}
