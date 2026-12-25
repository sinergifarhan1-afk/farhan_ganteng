"use client";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

/** Keyboard behaviour for a drawer opened by URL: focus moves in on open, Esc closes, focus returns to the opener. */
export function DrawerKeys({ close }: { close: string }) {
  const router = useRouter();
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    ref.current?.parentElement?.focus();
    return () => opener?.focus?.({ preventScroll: true });
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") router.push(close, { scroll: false }); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [close, router]);
  return <span ref={ref} hidden />;
}
