"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import type { Shot } from "../worlds";

/** Screenshots standing one behind the other, like dominoes. Picking one opens it at full size. */
export function Shots({ shots, name }: { shots: readonly Shot[]; name: string }) {
  const [open, setOpen] = useState(0);
  const sheet = useRef<HTMLDialogElement>(null);
  const shot = shots[open];
  return (
    <>
      <ul className="shots" data-phone={shots[0].h > shots[0].w || undefined} style={{ "--many": shots.length } as React.CSSProperties}>
        {shots.map((s, i) => (
          <li key={s.src}>
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => {
                setOpen(i);
                sheet.current?.showModal();
              }}
            >
              <Image src={s.src} width={s.w} height={s.h} alt={s.alt} sizes="(max-width: 760px) 80vw, 46vw" />
              <span>{s.title}</span>
            </button>
          </li>
        ))}
      </ul>
      <dialog ref={sheet} className="full" aria-label={`${name}: ${shot.title}`} onClick={(e) => e.target === sheet.current && sheet.current.close()}>
        <div className="full-top">
          <p>{shot.title}</p>
          <button type="button" onClick={() => sheet.current?.close()}>
            Close
          </button>
        </div>
        <div className="full-picture">
          <Image src={shot.src} width={shot.w} height={shot.h} alt={shot.alt} sizes="100vw" style={{ "--ratio": shot.w / shot.h } as React.CSSProperties} />
        </div>
      </dialog>
    </>
  );
}
