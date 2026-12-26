"use client";

import { useRef, useState } from "react";
import { person } from "../content";
import { setItUpAgain } from "../store";

type Phase = "writing" | "sending" | "sent";
const fields = ["name", "email", "message"] as const;

/** Email, links, a message card that tips up like a domino, and the button that runs everything backwards. */
export function Contact() {
  const card = useRef<HTMLDialogElement>(null);
  const [phase, setPhase] = useState<Phase>("writing");
  const [problem, setProblem] = useState("");
  /** Which fields are filled in. Each one is a pip on the domino. */
  const [done, setDone] = useState<Record<string, boolean>>({});

  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, data = Object.fromEntries(new FormData(form));
    setPhase("sending");
    setProblem("");
    try {
      const res = await fetch("/api/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, subject: "A message from your portfolio" }),
      });
      if (!res.ok) throw new Error();
      form.reset();
      setDone({});
      setPhase("sent");
      card.current?.close();
    } catch {
      setPhase("writing");
      setProblem("That did not send. What you wrote is still here, or you can email");
    }
  }

  return (
    <>
      <a className="mail" href={`mailto:${person.email}`}>
        {person.email}
      </a>
      <ul className="links">
        <li>
          <a href={person.linkedin}>LinkedIn</a>
        </li>
        <li>
          <a href={person.github}>GitHub</a>
        </li>
        <li className="scripted">
          <button type="button" aria-haspopup="dialog" onClick={() => (setPhase("writing"), card.current?.showModal())}>
            Write a message
          </button>
        </li>
        <li className="scripted moving">
          <button type="button" onClick={setItUpAgain}>
            Set it up again
          </button>
        </li>
      </ul>
      <p className="sent" role="status">
        {phase === "sent" && "Your message is on its way."}
      </p>
      <dialog ref={card} className="card" aria-labelledby="card-title" onClick={(e) => e.target === card.current && card.current.close()}>
        <form onSubmit={send} onInput={(e) => {
          const x = e.target as HTMLInputElement;
          setDone((was) => ({ ...was, [x.name]: x.validity.valid && x.value.trim() !== "" }));
        }}>
          <div className="half">
            <div className="card-top">
              <h3 id="card-title">Write a message</h3>
              <span className="pips" aria-hidden="true">
                {fields.map((f) => (
                  <i key={f} data-on={done[f] || undefined} />
                ))}
              </span>
            </div>
            <label>
              Your name
              <input name="name" required maxLength={100} autoComplete="name" />
            </label>
            <label>
              Your email
              <input name="email" type="email" required maxLength={200} autoComplete="email" />
            </label>
          </div>
          <div className="half">
            <label>
              Message
              <textarea name="message" required maxLength={4000} rows={4} />
            </label>
            {problem && (
              <p className="problem" role="alert">
                {problem} <a href={`mailto:${person.email}`}>{person.email}</a>.
              </p>
            )}
            <div className="card-end">
              <button type="submit" className="push-it" disabled={phase === "sending"}>
                {phase === "sending" ? "Sending" : "Send message"}
              </button>
              <button type="button" onClick={() => card.current?.close()}>
                Close
              </button>
            </div>
          </div>
        </form>
      </dialog>
    </>
  );
}
