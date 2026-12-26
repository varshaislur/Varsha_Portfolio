import { person } from "../content";
import { ContactLink } from "./ContactLink";
import { LightSwitch } from "./LightSwitch";
import { SoundSwitch } from "./SoundSwitch";
import { Halt } from "./Watch";
import { Way } from "./Way";

/** The top of a project page: back to the run, and the same light switch. */
export function ProjectHeader() {
  return (
    <header className="top">
      <Way to="run" href="/push" className="top-name">
        {person.name}
      </Way>
      <nav aria-label="Links">
        <SoundSwitch />
        <LightSwitch />
        <Way to="run" href="/push#work">
          All projects
        </Way>
        <Way to="facts" href="/facts" className="wide">
          Facts
        </Way>
        <Way to="run" href="/push#contact" className="wide">
          Contact me
        </Way>
      </nav>
    </header>
  );
}

/** The top of the facts: nothing to hear there. */
export function FactsHeader() {
  return (
    <header className="top">
      <Way to="run" href="/push" className="top-name">
        {person.name}
      </Way>
      <nav aria-label="Links">
        <LightSwitch />
        <Way to="run" href="/push#work" className="wide">
          All projects
        </Way>
        <Way to="run" href="/push#contact">
          Contact me
        </Way>
      </nav>
    </header>
  );
}

export function Header() {
  return (
    <header className="top">
      <a href="#start" className="top-name">
        {person.name}
      </a>
      <nav aria-label="Links">
        <span className="wide">
          <SoundSwitch />
        </span>
        <LightSwitch />
        <Halt />
        <Way to="facts" href="/facts" className="wide quiet">
          Facts
        </Way>
        <ContactLink />
      </nav>
    </header>
  );
}
