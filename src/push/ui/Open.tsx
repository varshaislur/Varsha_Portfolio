"use client";

import { useEffect } from "react";
import { setView, type View } from "../store";

/** Tells the 3D which page is open, once the page's words are in place. */
export function Open({ view }: { view: View }) {
  useEffect(() => {
    // One frame later the browser has put the page back where the visitor left it.
    const id = requestAnimationFrame(() => setView(view));
    return () => cancelAnimationFrame(id);
  }, [view]);
  return null;
}
