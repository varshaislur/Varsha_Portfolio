"use client";

import { useRef } from "react";
import { stops } from "../content";
import { goTo, useStop } from "../store";
import { SoundSwitch } from "./SoundSwitch";
import { Watch } from "./Watch";
import { Way } from "./Way";

// How far each fallen domino leans when the wave has stopped at the one standing. Same maths as the 3D ones.
const pitch = 22, height = 32, thick = 7;
const lean = (behind: number) => {
  let a = Math.asin((pitch - thick) / height);
  for (let i = 1; i < behind; i++) a += Math.asin((pitch * Math.cos(a) - thick) / height);
  return a;
};

function Row({ stop }: { stop: number }) {
  return stops.map((s, i) => (
    <span
      key={s.id}
      className="tile"
      data-now={i === stop || undefined}
      style={{ transform: i < stop ? `rotate(${lean(stop - i).toFixed(3)}rad)` : undefined, transitionDelay: `${Math.abs(stop - i) * 45}ms` }}
    />
  ));
}

export function Menu() {
  const stop = useStop();
  const sheet = useRef<HTMLDialogElement>(null);
  return (
    <>
      <nav className="row" aria-label="Stops">
        {stops.map((s, i) => (
          <a
            key={s.id}
            href={s.ready ? `#${s.id}` : undefined}
            aria-current={i === stop ? "location" : undefined}
            aria-disabled={!s.ready || undefined}
            onClick={(e) => {
              if (!s.ready) return;
              e.preventDefault();
              goTo(i);
            }}
          >
            <span
              className="tile"
              data-now={i === stop || undefined}
              style={{ transform: i < stop ? `rotate(${lean(stop - i).toFixed(3)}rad)` : undefined, transitionDelay: `${Math.abs(stop - i) * 45}ms` }}
            />
            <span className="tile-name">{s.label}</span>
          </a>
        ))}
      </nav>
      <button type="button" className="row-button" aria-haspopup="dialog" aria-label={`Menu. You are at ${stops[stop].label}`} onClick={() => sheet.current?.showModal()}>
        <Row stop={stop} />
      </button>
      <dialog ref={sheet} className="sheet" aria-label="Menu" onClick={(e) => e.target === sheet.current && sheet.current.close()}>
        <ol>
          {stops.map((s, i) => (
            <li key={s.id}>
              <button
                type="button"
                disabled={!s.ready}
                aria-current={i === stop ? "location" : undefined}
                onClick={() => {
                  sheet.current?.close();
                  goTo(i);
                }}
              >
                {s.label}
              </button>
            </li>
          ))}
        </ol>
        <div className="sheet-more">
          <Watch className="" onPick={() => sheet.current?.close()} />
          <SoundSwitch words />
          <Way to="facts" href="/facts" onClick={() => sheet.current?.close()}>
            Facts
          </Way>
        </div>
        <button type="button" className="sheet-close" onClick={() => sheet.current?.close()}>
          Close
        </button>
      </dialog>
    </>
  );
}
