import Link from "next/link";
import { ArrowUpRight, Award, Briefcase, GraduationCap, Users, type LucideIcon } from "lucide-react";
import { journey, type JourneyItem } from "@/data/journey";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "./SectionHeading";

const kindIcon: Record<JourneyItem["kind"], LucideIcon> = {
  work: Briefcase,
  mentor: Users,
  education: GraduationCap,
  milestone: Award,
};

export function Experience() {
  return (
    <section id="experience" className="relative border-t border-line bg-panel/60">
      <div className="mx-auto max-w-7xl px-5 py-24 md:px-10 md:py-36">
        <SectionHeading title="Experience and milestones." intro="Internships, mentoring, a hackathon podium, and the degree underneath it all." />
        <ol className="relative">
          <span className="absolute bottom-2 left-[19px] top-2 w-px bg-gradient-to-b from-electric/60 via-line-strong to-transparent md:left-[calc(25%+19px)]" aria-hidden="true" />
          {journey.map((item, i) => {
            const Icon = kindIcon[item.kind];
            return (
              <li key={item.id}>
                <Reveal delay={i * 60} className="grid gap-x-10 gap-y-2 pb-12 md:grid-cols-[25%_1fr] md:pb-14">
                  <p className="pl-14 font-mono text-sm text-dim md:pl-0 md:pt-2 md:text-right">{item.period}</p>
                  <div className="relative pl-14 md:pl-12">
                    <span className="absolute left-0 top-0 grid h-10 w-10 place-items-center rounded-full border border-line-strong bg-ink md:-left-0.5">
                      <Icon className="h-[18px] w-[18px] text-electric" aria-hidden="true" />
                    </span>
                    <h3 className="font-display text-xl font-medium tracking-tight md:text-2xl">{item.title}</h3>
                    <p className="text-sm text-cyan">{item.org}</p>
                    <p className="mt-3 max-w-xl text-base leading-relaxed text-dim">{item.summary}</p>
                    {item.href && (
                      <Link href={item.href} className="mt-3 inline-flex items-center gap-1 text-sm text-fg underline-offset-4 hover:underline">
                        {item.hrefLabel} <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                </Reveal>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
