import type { Metadata } from "next";
import { HEX } from "@/push/colours";
import { person } from "@/push/content";
import { Again } from "@/push/ui/Again";
import { ProjectHeader } from "@/push/ui/Header";
import { Open } from "@/push/ui/Open";
import { Shots } from "@/push/ui/Shots";
import { Way } from "@/push/ui/Way";
import { next, projectAt, projects } from "@/push/worlds";

type Props = { params: Promise<{ name: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => projects.map((p) => ({ name: p.path }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = projectAt((await params).name);
  return { title: `${p.name}, by ${person.name}`, description: p.line };
}

export default async function ProjectPage({ params }: Props) {
  const p = projectAt((await params).name), after = next(p.path);
  const pictures = ["", "-dark", "-tall", "-tall-dark"].map((x) => `--${["wide", "wide-dark", "tall", "tall-dark"][["", "-dark", "-tall", "-tall-dark"].indexOf(x)]}:url(/push/work/${p.path}${x}.webp)`).join(";");
  return (
    <>
      <style>{`html:root{--day:${p.colour};--night:${p.night};--on-day:${HEX[p.ink]};--now:${p.ink === "cream" ? HEX.butter : HEX.red}}.slot[data-scene=story]{${pictures}}.slot[data-scene=closer]{${pictures.replaceAll(".webp", "-closer.webp")}}.next{--to:${after.colour};--to-text:${HEX[after.ink]}}`}</style>
      <a className="skip" href="#facts">
        Skip to what it does
      </a>
      <Open view={p.path} />
      <ProjectHeader />
      <main className="project">
        <section className="slot" data-scene="story">
          <div className="say">
            <h1>{p.name}</h1>
            <p>{p.line}</p>
            <ul className="links">
              {p.live && (
                <li>
                  <a href={p.live}>Live site</a>
                </li>
              )}
              <li>
                <a href={p.code}>Code on GitHub</a>
              </li>
            </ul>
          </div>
          <Again />
        </section>
        <section id="facts" className="part facts">
          <h2>What it does</h2>
          <ul>
            {p.facts.map((f) => (
              <li key={f.title}>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </li>
            ))}
          </ul>
        </section>
        <section className="slot" data-scene="closer">
          <div className="say">
            <h2>{p.closer.title}</h2>
            <p>{p.closer.text}</p>
          </div>
        </section>
        <section className="part made">
          <h2>{p.team ?? "How it looks"}</h2>
          <Shots shots={p.shots} name={p.name} />
        </section>
        <section className="slot next" data-scene="next">
          <Way to={after.path} href={`/work/${after.path}`}>
            <span>Next project</span> <strong>Open {after.name}</strong>
          </Way>
        </section>
      </main>
    </>
  );
}
