import { Fragment } from "react";
import { pushesTo, total } from "@/push/commits";
import { about, path, person, tools, work } from "@/push/content";
import { Clock } from "@/push/ui/Clock";
import { Contact } from "@/push/ui/Contact";
import { Header } from "@/push/ui/Header";
import { Menu } from "@/push/ui/Menu";
import { Open } from "@/push/ui/Open";
import { Watch } from "@/push/ui/Watch";
import { Way } from "@/push/ui/Way";

export default function PushPage() {
  return (
    <>
      <a className="skip" href="#about">
        Skip to About
      </a>
      <Header />
      <Open view="run" />
      <main>
        <section id="start" className="stop">
          <div className="copy">
            <h1 className="hidden-text">{person.name}</h1>
            <p>
              {person.role}
              <br />
              {person.job}
            </p>
            <Watch />
          </div>
        </section>
        <section id="about" className="stop">
          <div className="copy">
            <h2 className="hidden-text">About</h2>
            {about.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        </section>
        <section id="tools" className="stop">
          <div className="copy tools">
            <h2 className="hidden-text">What I work with</h2>
            <ul>
              {tools.map((t) => (
                <li key={t.name} data-thing="" style={{ "--ball": `var(--c-${t.ball})` } as React.CSSProperties}>
                  <h3>{t.name}</h3>
                  <p>
                    {t.items.map((item, i) => (
                      <Fragment key={item}>
                        {item}
                        {i < t.items.length - 1 && (
                          <>
                            <span className="comma">, </span>
                            <br />
                          </>
                        )}
                      </Fragment>
                    ))}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>
        <section id="work" className="stop">
          <div className="copy list">
            <h2 className="hidden-text">Work</h2>
            <p className="hint">Eight projects. Pick one to see what it does.</p>
            <ul>
              {work.map((w) => (
                <li key={w.id} data-thing="">
                  <Way to={w.path} href={`/work/${w.path}`}>
                    <strong>{w.name}</strong> <span>{w.text}</span> <em>Open project</em>
                  </Way>
                </li>
              ))}
            </ul>
          </div>
        </section>
        <section id="path" className="stop">
          <div className="copy list">
            <h2 className="hidden-text">Where it led</h2>
            <p className="hint">Five places, and where I am now. Pick one to read about it.</p>
            <ul>
              {path.map((x) => {
                const words = (
                  <>
                    <strong>{x.name}</strong> <span>{x.text}</span> {x.open && <em>{x.open}</em>}
                  </>
                );
                return (
                  <li key={x.id} data-thing="">
                    {x.href ? <a href={x.href}>{words}</a> : <p tabIndex={0}>{words}</p>}
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
        <section id="pushes" className="stop">
          <div className="copy pushes">
            <h2 className="hidden-text">Every push</h2>
            <p className="count">
              <strong data-count="">{total}</strong> <span>
                public commits<span className="since"> since August 2023</span>
                <span className="more">, the oldest on the outside</span>.
              </span>
            </p>
            <p data-note="Pick a domino to see what it was.">Pick a domino to see what it was.</p>
            <ul>
              {[...work, { id: undefined, name: "Everything else", colour: "var(--cream)" }].map((x) => (
                <li key={x.name} data-thing="" style={{ "--ball": x.colour } as React.CSSProperties}>
                  <p tabIndex={0}>
                    {x.name} <span>{pushesTo(x.id)}</span>
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>
        <section id="places" className="stop">
          <div className="copy places">
            <h2 className="hidden-text">Mumbai to Pune</h2>
            <p>
              Home is Mumbai. Work is Pune. <Clock />
            </p>
            <p data-note="Pick a toy to see what it is.">Pick a toy to see what it is.</p>
          </div>
        </section>
        <section id="above" className="stop">
          <div className="copy">
            <h2 className="hidden-text">From above</h2>
            <p>And that is still the first push.</p>
          </div>
        </section>
        <section id="contact" className="stop">
          <div className="copy contact">
            <h2 className="hidden-text">Contact me</h2>
            <Contact />
          </div>
        </section>
      </main>
      <Menu />
    </>
  );
}
