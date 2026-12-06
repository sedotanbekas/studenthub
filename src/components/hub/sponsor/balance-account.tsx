"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { SponsorBalanceDto } from "@/lib/frontend/ad-types";
import { useHub } from "../context";
import { Icon } from "../icon";

/** Rekening tujuan top-up dengan tombol "Salin" (nomor tanpa spasi agar siap ditempel di aplikasi bank). */
export function AccountCard({ account }: { account: SponsorBalanceDto["topUpAccount"] }) {
  const { toast } = useHub();
  const [copied, setCopied] = useState(false);
  if (!account) {
    return <div className="bank-card is-empty">
      <span className="bank-icon" aria-hidden="true"><Icon name="wallet" size={22} /></span>
      <div><strong>Rekening belum diatur admin</strong><p>Top-up dibuka setelah admin studenthub.id mengatur rekening tujuan.</p></div>
    </div>;
  }
  const number = account.accountNumber;
  async function copy() {
    try {
      await navigator.clipboard.writeText(number.replace(/\s+/g, ""));
      setCopied(true);
      toast("Nomor rekening disalin.");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast("Tidak dapat menyalin otomatis. Salin nomor rekening secara manual.");
    }
  }
  return <div className="bank-card">
    <span className="kicker">Transfer ke</span>
    <span className="bank-name">{account.bankName}</span>
    <div className="bank-row">
      <strong className="bank-number">{number}</strong>
      <Button size="sm" icon={copied ? "check" : "copy"} onClick={() => void copy()} aria-label={`Salin nomor rekening ${number}`}>{copied ? "Tersalin" : "Salin"}</Button>
    </div>
    <span className="bank-holder">a.n. {account.accountHolder}</span>
  </div>;
}
