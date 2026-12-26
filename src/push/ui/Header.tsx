import { person } from "../content";
import { ContactLink } from "./ContactLink";
import { LightSwitch } from "./LightSwitch";
import { Way } from "./Way";

/** The top of a project page: back to the run, and the same light switch. */
export function ProjectHeader() {
  return (
    <header className="top">
      <Way to="run" href="/push" className="top-name">
        {person.name}
      </Way>
      <nav aria-label="Links">
        <LightSwitch />
        <Way to="run" href="/push#work">
          All projects
        </Way>
        <Way to="run" href="/push#contact" className="wide">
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
        <LightSwitch />
        <a href={person.github} className="wide">
          GitHub
        </a>
        <a href={person.linkedin} className="wide">
          LinkedIn
        </a>
        <ContactLink />
      </nav>
    </header>
  );
}
