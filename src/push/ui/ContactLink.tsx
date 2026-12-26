"use client";

import { stops } from "../content";
import { goTo } from "../store";

/** Goes to the last stop. Without scripts it is an ordinary link to that part of the page. */
export function ContactLink() {
  return (
    <a
      href="#contact"
      className="quiet"
      onClick={(e) => {
        e.preventDefault();
        goTo(stops.length - 1);
      }}
    >
      Contact me
    </a>
  );
}
