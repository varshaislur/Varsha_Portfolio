import Link from "next/link";
import { ArrowUpRight, Github, Trophy } from "lucide-react";
import { featuredProjects, otherProjects, type Project } from "@/data/projects";
import { CardStack } from "@/components/ui/CardStack";
import { DeviceFrame } from "@/components/ui/DeviceFrame";
import { Reveal } from "@/components/ui/Reveal";
import { Spotlight } from "@/components/ui/Spotlight";
import { cn } from "@/lib/utils";
import { SectionHeading } from "./SectionHeading";

function host(url: string) {
  try {
    return new URL(url).host;
  } catch {
    return "";
  }
}

function ProjectLinks({ project }: { project: Project }) {
  const cls =
    "inline-flex items-center gap-1.5 rounded-full border border-line px-3.5 py-1.5 text-sm text-dim transition-colors hover:border-line-strong hover:text-fg";
  return (
    <div className="flex flex-wrap gap-2">
      {project.githubUrl && (
        <a href={project.githubUrl} target="_blank" rel="noopener noreferrer" className={cls} aria-label={`${project.title} on GitHub`}>
          <Github className="h-4 w-4" aria-hidden="true" /> GitHub
        </a>
      )}
      {project.liveUrl && (
        <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" className={cls} aria-label={`${project.title} live demo`}>
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" /> Live demo
        </a>
      )}
    </div>
  );
}

function Tags({ tags }: { tags: string[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1.5 font-mono text-xs text-faint">
      {tags.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ul>
  );
}

function FeaturedProject({ project, flip }: { project: Project; flip: boolean }) {
  return (
      <article className="group grid items-center gap-8 lg:grid-cols-12 lg:gap-14">
        <Link
          href={`/projects/${project.id}`}
          className={cn("relative lg:col-span-7", flip && "lg:order-2")}
          aria-label={`${project.title}, view project details`}
        >
          <div className="absolute -inset-6 -z-10 rounded-[2rem] bg-[radial-gradient(closest-side,rgba(109,59,255,0.16),transparent)] opacity-60 transition-opacity duration-700 group-hover:opacity-100" aria-hidden="true" />
          <div className="transition-transform duration-700 ease-out [transform-style:preserve-3d] lg:group-hover:[transform:perspective(1400px)_rotateY(var(--tilt))_translateY(-6px)]" style={{ "--tilt": flip ? "2.5deg" : "-2.5deg" } as React.CSSProperties}>
            <DeviceFrame
              src={project.image}
              alt={`${project.title} screenshot`}
              label={host(project.liveUrl) || project.title.toLowerCase().replace(/\s+/g, "")}
              mobile={project.isMobileProject}
              sizes="(min-width: 1024px) 58vw, 100vw"
            />
          </div>
        </Link>

        <div className={cn("lg:col-span-5", flip && "lg:order-1")}>
          {project.highlight && (
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-cyan/30 bg-cyan/[0.06] px-3 py-1 text-xs text-cyan">
              <Trophy className="h-3.5 w-3.5" aria-hidden="true" /> {project.highlight}
            </p>
          )}
          <h3 className="font-display text-3xl font-semibold tracking-[-0.03em] md:text-4xl">{project.title}</h3>
          <p className="mt-4 text-base leading-relaxed text-dim md:text-lg">{project.description}</p>
          <ul className="mt-5 space-y-1.5 text-sm text-dim">
            {project.features.slice(0, 3).map((f) => (
              <li key={f} className="flex gap-2.5">
                <span className="mt-[0.6em] h-px w-3 shrink-0 bg-electric" aria-hidden="true" />
                {f}
              </li>
            ))}
          </ul>
          <div className="mt-6">
            <Tags tags={project.tags} />
          </div>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              href={`/projects/${project.id}`}
              className="inline-flex items-center gap-2 rounded-full bg-fg px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-white"
            >
              View project <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <ProjectLinks project={project} />
          </div>
        </div>
      </article>
  );
}

function CompactProject({ project, delay }: { project: Project; delay: number }) {
  return (
    <Reveal delay={delay} className="h-full">
      <Spotlight as="article" className="group flex h-full flex-col rounded-2xl p-4 hover:-translate-y-1">
        <Link href={`/projects/${project.id}`} aria-label={`${project.title}, view project details`}>
          <DeviceFrame
            src={project.image}
            alt={`${project.title} screenshot`}
            mobile={project.isMobileProject}
            sizes="(min-width: 1024px) 30vw, (min-width: 768px) 45vw, 100vw"
            className="shadow-none"
          />
        </Link>
        <div className="flex flex-1 flex-col px-2 pb-2 pt-5">
          <h3 className="font-display text-xl font-medium tracking-tight">{project.title}</h3>
          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-dim">{project.description}</p>
          <div className="mt-4">
            <Tags tags={project.tags.slice(0, 4)} />
          </div>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-5">
            <ProjectLinks project={project} />
            <Link href={`/projects/${project.id}`} className="text-sm text-fg underline-offset-4 hover:underline">
              Details
            </Link>
          </div>
        </div>
      </Spotlight>
    </Reveal>
  );
}

export function Projects() {
  return (
    <section id="projects" className="relative mx-auto max-w-7xl px-5 py-24 md:px-10 md:py-36">
      <SectionHeading
        title="Selected work."
        intro="Three flagship builds that combine full-stack engineering with AI, followed by the rest of the shelf."
      />
      <CardStack>
        {featuredProjects.map((p, i) => (
          <FeaturedProject key={p.id} project={p} flip={i % 2 === 1} />
        ))}
      </CardStack>

      <Reveal className="mb-10 mt-28 md:mt-40">
        <h3 className="font-display text-2xl font-medium tracking-tight md:text-3xl">More projects</h3>
      </Reveal>
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {otherProjects.map((p, i) => (
          <CompactProject key={p.id} project={p} delay={(i % 3) * 80} />
        ))}
      </div>
    </section>
  );
}
