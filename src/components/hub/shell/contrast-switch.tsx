"use client";
import { useEffect, useState } from "react";
import { Switch } from "@/components/ui/field";
import { applyContrast, readContrast, writeContrast } from "@/lib/frontend/theme";

/** Sakelar "Tampilan kontras tinggi" per perangkat; penerapan awal dilakukan appearanceBoot sebelum lukisan pertama. */
export function ContrastSwitch() {
  const [on, setOn] = useState(false);
  useEffect(() => { const stored = readContrast(localStorage); Promise.resolve().then(() => setOn(stored)); }, []);
  function toggle(next: boolean) {
    writeContrast(localStorage, next);
    setOn(next);
    applyContrast(next);
  }
  return <div className="contrast-switch"><Switch label="Tampilan kontras tinggi" checked={on} onChange={toggle} /></div>;
}
