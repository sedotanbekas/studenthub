import type { ReactNode } from "react";
import { cx } from "./cx";

export interface PageHeaderProps {
  readonly title: string;
  readonly description?: ReactNode;
  readonly actions?: ReactNode;
  readonly embedded?: boolean;
}

export function PageHeader({ title, description, actions, embedded }: PageHeaderProps) {
  return <div className={cx("page-heading", embedded && "embedded")}>
    {!embedded && <div><h1>{title}</h1>{description && <p>{description}</p>}</div>}
    {actions && <div className="heading-actions">{actions}</div>}
  </div>;
}
