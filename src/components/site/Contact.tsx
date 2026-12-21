import { ArrowUpRight, Download, Github, Linkedin, Mail } from "lucide-react";
import { profile } from "@/data/profile";
import { Reveal } from "@/components/ui/Reveal";
import { ContactForm } from "./ContactForm";

const links = [
  { icon: Mail, label: "Email", value: profile.email, href: `mailto:${profile.email}` },
  { icon: Github, label: "GitHub", value: "github.com/varshaislur", href: profile.github },
  { icon: Linkedin, label: "LinkedIn", value: "linkedin.com/in/varsha-islur", href: profile.linkedin },
  { icon: Download, label: "Resume", value: "Download PDF", href: profile.resume },
];

export function Contact() {
  return (
    <section id="contact" className="relative overflow-hidden">
      {/* ambient orb */}
      <div className="pointer-events-none absolute -right-40 top-10 h-[520px] w-[520px] md:-right-24" aria-hidden="true">
        <div className="orbit h-full w-full rounded-full opacity-60 [background:conic-gradient(from_0deg,transparent,rgba(109,59,255,0.35),rgba(90,30,230,0.3),transparent_60%)] [mask-image:radial-gradient(closest-side,transparent_62%,#000_63%,#000_64%,transparent_66%)]" />
        <div className="absolute inset-[18%] rounded-full bg-[radial-gradient(closest-side,rgba(46,230,197,0.14),transparent)]" />
      </div>

      <div className="relative mx-auto max-w-7xl px-5 py-24 md:px-10 md:py-36">
        <Reveal className="max-w-3xl">
          <h2 className="font-display text-5xl font-semibold leading-[0.98] tracking-[-0.04em] md:text-8xl">
            Let&apos;s build something together.
          </h2>
          <p className="mt-6 max-w-lg text-base leading-relaxed text-dim md:text-lg">
            I&apos;m open to software engineering roles and collaborations, especially where AI is part of the product. Send a
            note and I&apos;ll get back to you.
          </p>
        </Reveal>

        <div className="mt-16 grid gap-12 lg:grid-cols-12">
          <Reveal className="lg:col-span-5">
            <ul className="divide-y divide-line border-y border-line">
              {links.map((l) => (
                <li key={l.label}>
                  <a
                    href={l.href}
                    {...(l.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    {...(l.label === "Resume" ? { download: true } : {})}
                    className="group flex items-center gap-4 py-5 transition-colors hover:text-fg"
                  >
                    <l.icon className="h-5 w-5 text-electric" aria-hidden="true" />
                    <span className="flex-1">
                      <span className="block text-sm text-dim">{l.label}</span>
                      <span className="block break-all text-base">{l.value}</span>
                    </span>
                    <ArrowUpRight className="h-4 w-4 text-faint transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-fg" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={100} className="lg:col-span-7">
            <ContactForm />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
