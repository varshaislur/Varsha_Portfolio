"use client";

import { Children, useEffect, useRef, type ReactNode } from "react";

const TOP = 88; // clears the navbar
const PEEK = 22; // visible edge of each card behind

export function CardStack({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const cards = Array.from(el.children) as HTMLElement[];
    const wide = window.matchMedia("(min-width: 1024px) and (prefers-reduced-motion: no-preference)");
    let frame = 0;
    let on = false;

    const update = () => {
      frame = 0;
      if (!on) return;
      const rects = cards.map((c) => c.getBoundingClientRect());
      // how far each card has slid over the one before it (0 to 1)
      const cover = cards.map((_, i) => {
        if (i === 0) return 0;
        const gap = rects[i].top - (TOP + i * PEEK);
        return Math.min(1, Math.max(0, 1 - gap / rects[i - 1].height));
      });
      cards.forEach((c, i) => {
        const depth = cover.slice(i + 1).reduce((a, b) => a + b, 0);
        c.style.setProperty("--scale", String(1 - depth * 0.05));
        c.style.setProperty("--shade", String(Math.min(0.7, depth * 0.45)));
      });
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(update);
    };

    const layout = () => {
      cards.forEach((c) => c.removeAttribute("style"));
      el.removeAttribute("data-stack");
      if (!wide.matches) {
        on = false;
        return;
      }
      el.setAttribute("data-stack", "");
      const height = Math.max(...cards.map((c) => c.offsetHeight));
      // only stack if the tallest card fits on screen, so nothing gets cut off
      on = height + TOP + PEEK * (cards.length - 1) <= window.innerHeight;
      if (!on) {
        el.removeAttribute("data-stack");
        return;
      }
      cards.forEach((c, i) => {
        c.style.minHeight = `${height}px`;
        c.style.top = `${TOP + i * PEEK}px`;
        // makes all cards leave the screen together
        c.style.marginBottom = `${(cards.length - 1 - i) * PEEK}px`;
      });
      update();
    };

    layout();
    document.fonts?.ready.then(layout);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", layout);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", layout);
    };
  }, []);

  return (
    <div ref={root} className="card-stack">
      {Children.map(children, (child) => (
        <div className="stack-item">
          <div className="stack-card">{child}</div>
        </div>
      ))}
    </div>
  );
}
