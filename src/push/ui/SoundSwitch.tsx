"use client";

import { setSound, useSound } from "../store";

/** A loudspeaker whose waves come and go with the sound. */
export function SoundSwitch({ words }: { words?: boolean }) {
  const on = useSound();
  return (
    <button type="button" role="switch" aria-checked={on} aria-label="Sound" title={on ? "Turn the sound off" : "Turn the sound on"} className="sound scripted moving" onClick={() => setSound(!on)}>
      <svg viewBox="0 0 30 24" width="30" height="24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M2.5 9v6h4.2L13 20V4L6.7 9Z" fill="currentColor" />
        <path className="waves" d="M17.5 8.5a5 5 0 0 1 0 7" />
        <path className="waves" d="M21.5 5a10 10 0 0 1 0 14" />
        <path className="mute" d="m18.5 9 6 6m0-6-6 6" />
      </svg>
      {words && <span>{on ? "Sound is on" : "Sound is off"}</span>}
    </button>
  );
}
