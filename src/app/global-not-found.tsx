import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found | Varsha Islur" };

// Two root layouts means there is no single layout to build a 404 from. This one brings its own few styles, because
// anything it imports (fonts, style sheets) would be added to every other page as well.
const css = `
html{background:#a6d6f4;color:#18226b;font:500 19px/1.45 system-ui,sans-serif}
body{margin:0;min-height:100svh;display:flex;flex-direction:column;justify-content:center;padding:0 clamp(18px,6vw,96px);box-sizing:border-box}
h1{margin:0;font-size:clamp(38px,8vw,96px);line-height:1;letter-spacing:-.04em;font-weight:800;text-wrap:balance}
p{margin:.9em 0 1.4em;max-width:32em}
a{color:inherit;font-weight:650;text-underline-offset:.25em}
@media (prefers-color-scheme:dark){html{background:#0a1130;color:#fffaf0}}
`;

export default function GlobalNotFound() {
  return (
    <html lang="en">
      <body>
        <style>{css}</style>
        <h1>This page has fallen over.</h1>
        <p>There is nothing at this address. The rest of the portfolio is still standing.</p>
        <Link href="/">Go to the start</Link>
      </body>
    </html>
  );
}
