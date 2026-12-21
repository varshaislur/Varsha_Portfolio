"use client";

import { useEffect } from "react";

/** Publishes scroll and pointer position as CSS variables for the .plx-* layers. */
export function Parallax() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = document.documentElement;
    let frame = 0;
    let x = 0;
    let y = 0;
    const write = () => {
      frame = 0;
      root.style.setProperty("--sy", String(Math.min(window.scrollY, window.innerHeight)));
      root.style.setProperty("--px", x.toFixed(3));
      root.style.setProperty("--py", y.toFixed(3));
    };
    const queue = () => {
      frame ||= requestAnimationFrame(write);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      x = e.clientX / window.innerWidth - 0.5;
      y = e.clientY / window.innerHeight - 0.5;
      queue();
    };
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("pointermove", move, { passive: true });
    write();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("pointermove", move);
    };
  }, []);
  return null;
}
