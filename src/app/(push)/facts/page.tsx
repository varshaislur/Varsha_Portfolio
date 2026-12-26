import type { Metadata } from "next";
import { total } from "@/push/commits";
import { about, path, person, stops, tools, work } from "@/push/content";
import { FactsHeader } from "@/push/ui/Header";
import { Open } from "@/push/ui/Open";
import { Print } from "@/push/ui/Print";
import { Way } from "@/push/ui/Way";

export const metadata: Metadata = { title: `Facts about ${person.name}`, description: person.description };

const floor = stops[0];
/** Where the pips of a domino go, for as many as there are entries under a heading. */
const places: Record<number, [number, number][]> = {
  6: [[0, 0], [0, 1], [0, 2], [2, 0], [2, 1], [2, 2]],
  8: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 2], [2, 0], [2, 1], [2, 2]],
};
function Title({ many, children }: { many: number; children: React.ReactNode }) {
  return (
    <h2>
      <svg viewBox="0 0 36 36" aria-hidden="true">
        <rect width="36" height="36" rx="8" />
        {places[many]?.map(([x, y]) => (
          <circle key={`${x}${y}`} cx={9 + x * 9} cy={9 + y * 9} r="2.9" />
        ))}
      </svg>
      {children}
    </h2>
  );
}

/** Everything somebody hiring needs, on one large domino. It prints on one page. */
export default function FactsPage() {
  return (
    <>
      <style>{`html:root{--day:${floor.day};--night:${floor.night};--on-day:var(--ink)}`}</style>
      <Open view="facts" />
      <FactsHeader />
      <main className="tablet">
        <div className="face">
          <h1>{person.name}</h1>
          <p className="lead">
            {person.role} {person.job}
          </p>
          <ul className="reach">
            <li>
              <a href={`mailto:${person.email}`}>{person.email}</a>
            </li>
            {[person.github, person.linkedin].map((x) => (
              <li key={x}>
                <a href={x}>{x.replace("https://", "")}</a>
              </li>
            ))}
          </ul>
          <p>
            {about[0]} {about[1]}
          </p>
          <Title many={path.length}>Where it led</Title>
          <ol>
            {[...path].reverse().map((x) => (
              <li key={x.id}>
                <h3>{x.fact[0]}</h3>
                <p className="when">{x.when}</p>
                <p>{x.fact[1]}</p>
              </li>
            ))}
          </ol>
          <Print />
        </div>
        <div className="face">
          <Title many={tools.length}>What I work with</Title>
          <dl>
            {tools.map((t) => (
              <div key={t.name} style={{ "--ball": `var(--c-${t.ball})` } as React.CSSProperties}>
                <dt>{t.name}</dt>
                <dd>{t.items.join(", ")}</dd>
              </div>
            ))}
          </dl>
          <Title many={work.length}>Work</Title>
          <ul>
            {work.map((w) => (
              <li key={w.id} style={{ "--ball": w.colour } as React.CSSProperties}>
                <h3>
                  <Way to={w.path} href={`/work/${w.path}`}>
                    {w.name}
                  </Way>
                </h3>
                <p>{w.text}</p>
              </li>
            ))}
          </ul>
          <p className="since">{total} public commits on GitHub since August 2023.</p>
        </div>
      </main>
    </>
  );
}
