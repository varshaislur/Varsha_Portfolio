import { BrainCircuit, Code2, Database, Layout, Server, Wrench, type LucideIcon } from "lucide-react";
import { skills, type Skill } from "@/data/skills";
import { Reveal } from "@/components/ui/Reveal";
import { Spotlight } from "@/components/ui/Spotlight";
import { SectionHeading } from "./SectionHeading";

const icons: Record<Skill["icon"], LucideIcon> = {
  frontend: Layout,
  backend: Server,
  languages: Code2,
  databases: Database,
  ai: BrainCircuit,
  tools: Wrench,
};

export function Skills() {
  return (
    <section id="skills" className="relative border-y border-line bg-panel/60">
      <div className="mx-auto max-w-7xl px-5 py-24 md:px-10 md:py-36">
        <SectionHeading title="The toolkit." intro="What I reach for across the stack, drawn from the projects below." />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {skills.map((group, i) => {
            const Icon = icons[group.icon];
            return (
              <Reveal key={group.name} delay={(i % 3) * 80}>
                <Spotlight as="article" className="h-full rounded-2xl p-6 md:p-7">
                  <div className="flex items-center gap-3">
                    <span className="grid h-9 w-9 place-items-center rounded-lg border border-line-strong bg-white/[0.03]">
                      <Icon className="h-[18px] w-[18px] text-cyan" aria-hidden="true" />
                    </span>
                    <h3 className="font-display text-lg font-medium tracking-tight">{group.name}</h3>
                  </div>
                  <ul className="mt-6 flex flex-wrap gap-2">
                    {group.items.map((item) => (
                      <li
                        key={item}
                        className="rounded-full border border-line bg-white/[0.02] px-3 py-1 text-sm text-dim transition-colors duration-300 hover:border-electric/50 hover:text-fg"
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                </Spotlight>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
