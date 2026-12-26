"use client";

import { setTheme, useTheme } from "../store";

export function LightSwitch() {
  const dark = useTheme() === "dark";
  return (
    <button
      type="button"
      role="switch"
      aria-checked={!dark}
      aria-label="Lights"
      title={dark ? "Turn the lights on" : "Turn the lights off"}
      className="switch"
      onClick={() => setTheme(dark ? "light" : "dark")}
    >
      <span />
    </button>
  );
}
