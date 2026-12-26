"use client";

import { useEffect, useRef } from "react";
import { getView, onView } from "../store";

/** The canvas behind every page. three.js is only fetched once the words are already on screen, and never for the facts. */
export function Stage() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let stop: (() => void) | undefined;
    let gone = false, asked = false;
    const start = () => {
      if (asked || !getView() || getView() === "facts") return;
      asked = true;
      import("../gl/host")
        // In development React mounts twice. Two renderers on one canvas break each other, so check before starting.
        .then(({ host }) => (gone ? undefined : host(canvas.current!)))
        .then((end) => (gone ? end?.() : (stop = end)))
        .catch((error) => {
          // No WebGL, or a graphics driver that refuses: the page keeps its still pictures.
          document.documentElement.dataset.still = "";
          console.warn("The 3D view could not start.", error);
        });
    };
    const off = onView(start);
    start();
    return () => {
      gone = true;
      off();
      stop?.();
    };
  }, []);
  return <canvas ref={canvas} className="stage" aria-hidden="true" />;
}
