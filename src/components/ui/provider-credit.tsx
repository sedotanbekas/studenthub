import { cx } from "./cx";

export interface ProviderCreditProps {
  readonly tone?: "default" | "on-banner";
}

export function ProviderCredit({ tone = "default" }: ProviderCreditProps) {
  return <p className={cx("provider-credit", tone === "on-banner" && "on-banner")}>didukung <span className="brand-word">studenthub.id</span></p>;
}
