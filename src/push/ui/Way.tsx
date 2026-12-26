"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { leaveFor, type View } from "../store";

let leaving = false;
/** A link to another page of the site. The 3D plays its way out first, then the page changes. */
export function Way({ to, href, ...rest }: { to: View; href: string } & Omit<React.ComponentProps<typeof Link>, "href">) {
  const router = useRouter();
  return (
    <Link
      {...rest}
      href={href}
      onClick={async (e) => {
        if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // a new tab or window
        e.preventDefault();
        if (leaving) return;
        leaving = true;
        // However the picture gets on, the page always changes.
        await Promise.race([leaveFor(to), new Promise((done) => setTimeout(done, 4000))]);
        leaving = false;
        router.push(href);
      }}
    />
  );
}
