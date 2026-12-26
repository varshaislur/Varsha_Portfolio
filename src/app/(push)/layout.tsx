import type { Metadata, Viewport } from "next";
import { Onest, Unbounded } from "next/font/google";
import { HEX } from "@/push/colours";
import { person, stops } from "@/push/content";
import { InlineScript } from "@/push/ui/InlineScript";
import { Stage } from "@/push/ui/Stage";
import "./push.css";

const reading = Onest({ subsets: ["latin"], variable: "--f-reading", display: "swap" });
const heading = Unbounded({ subsets: ["latin"], variable: "--f-heading", display: "swap" });

export const metadata: Metadata = {
  title: person.name,
  description: person.description,
  // Not the live site yet.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: stops[0].day },
    { media: "(prefers-color-scheme: dark)", color: stops[0].night },
  ],
};

// Runs before the first paint, so nobody sees the wrong mode or the wrong floor flash by.
const pickTheme = `(function(){var d=document.documentElement,t;try{t=localStorage.getItem("theme")}catch(e){}if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";d.dataset.theme=t;d.dataset.js="";var h=location.hash.slice(1);if(${JSON.stringify(stops.filter((s) => s.ready).map((s) => s.id))}.indexOf(h)>0)d.dataset.stop=h})()`;

// The colours of every stop, for the page. The 3D reads the same table.
const colours =
  `:root{${Object.entries(HEX).map(([k, v]) => `--c-${k}:${v}`).join(";")}}` +
  stops.map((s) => `[data-stop="${s.id}"],#${s.id}{--day:${s.day};--night:${s.night};--on-day:var(--${s.text});--now:${s.text === "cream" ? "#ffd75e" : "var(--red)"}}`).join("") +
  // What stands in for the 3D when a browser cannot show it.
  stops.filter((s) => s.ready).map((s) => `#${s.id}{--wide:url(/push/${s.id}.webp);--wide-dark:url(/push/${s.id}-dark.webp);--tall:url(/push/${s.id}-tall.webp);--tall-dark:url(/push/${s.id}-tall-dark.webp)}`).join("");

export default function PushLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${reading.variable} ${heading.variable}`} data-theme="light" data-stop="start" suppressHydrationWarning>
      <head>
        <InlineScript html={pickTheme} />
        <style dangerouslySetInnerHTML={{ __html: colours }} />
      </head>
      <body>
        {/* One canvas for every page, so going from one to another never starts the 3D again. */}
        <Stage />
        {children}
      </body>
    </html>
  );
}
