import { skills } from "@/data/skills";

const items = [...new Set(skills.flatMap((s) => s.items))];

export function SkillMarquee() {
  return (
    <div className="marquee" aria-hidden="true">
      {[0, 1].map((copy) => (
        <ul key={copy}>
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ))}
    </div>
  );
}
