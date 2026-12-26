"use client";

import { useEffect } from "react";
import { setView, type View } from "../store";

/** Tells the 3D which page is open, once the page's words are in place. */
export function Open({ view }: { view: View }) {
  useEffect(() => {
    // One frame later the browser has put the page back where the visitor left it. While a page turns there are no frames.
    const open = () => {
      cancelAnimationFrame(frame);
      clearTimeout(late);
      setView(view);
    };
    const frame = requestAnimationFrame(open), late = setTimeout(open, document.documentElement.dataset.turning ? 0 : 400);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(late);
    };
  }, [view]);
  return null;
}
