"use client";
import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { capturePage } from "../page-slide";

/** Kembali seperti iOS: ke halaman sebelumnya di dalam hub bila ada (riwayat tab ini), selain itu ke beranda. */
export function useBack(): () => void {
  const router = useRouter();
  const pathname = usePathname();
  const visited = useRef<string[]>([]);
  useEffect(() => {
    const stack = visited.current;
    if (stack.at(-2) === pathname) stack.pop();
    else if (stack.at(-1) !== pathname) stack.push(pathname);
  }, [pathname]);
  // router.back() memicu popstate yang ditangkap page-slide; jalur cadangan menangkap sendiri.
  return () => { if (visited.current.length > 1) router.back(); else { capturePage("back"); router.replace("/hub", { scroll: false }); } };
}
