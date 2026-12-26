"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { leaveFor, setWatching, type View } from "../store";
import { canTurn, turnTo } from "./turn";

let leaving = false;
/** A link to another page of the site. Where the 3D has a way there it plays it first, and otherwise the page tips over. */
export function Way({ to, href, onClick, ...rest }: { to: View; href: string } & Omit<React.ComponentProps<typeof Link>, "href">) {
  const router = useRouter();
  return (
    <Link
      {...rest}
      href={href}
      onClick={async (e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // a new tab or window
        e.preventDefault();
        if (leaving) return;
        leaving = true;
        setWatching(false);
        const go = () => router.push(href);
        // Back at the slabs the camera climbs out of the project, which is a page change of its own.
        const turns = canTurn() && !href.endsWith("#work"), out = leaveFor(to, !turns);
        // However the picture gets on, the page always changes.
        if (out) await Promise.race([out, new Promise((done) => setTimeout(done, 4000))]);
        leaving = false;
        if (out || !turns) go();
        else turnTo(to, go);
      }}
    />
  );
}
