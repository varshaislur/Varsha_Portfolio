import { Bot, GraduationCap, Layers, Smartphone } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { Spotlight } from "@/components/ui/Spotlight";
import { SectionHeading } from "./SectionHeading";

const facts = [
  { icon: GraduationCap, title: "Computer Engineering", text: "B.Tech at D.J. Sanghvi College of Engineering, graduating 2026, CGPA 9.2." },
  { icon: Layers, title: "Full-stack by habit", text: "React and Next.js on the front, Node.js, Express and MongoDB behind it." },
  { icon: Bot, title: "Applied AI", text: "Gemini and OpenAI features inside real products, from question papers to stock optimization." },
  { icon: Smartphone, title: "Web and mobile", text: "React Native apps in professional work, and a mentor to seven students." },
];

export function About() {
  return (
    <section id="about" className="relative mx-auto max-w-7xl px-5 py-24 md:px-10 md:py-36">
      <SectionHeading title="Software that ships, with AI where it earns its place." />
      <div className="grid gap-12 lg:grid-cols-12">
        <Reveal className="space-y-5 text-base leading-relaxed text-dim md:text-lg lg:col-span-5">
          <p>
            I&apos;m a computer engineering student who likes building complete products: the interface, the API behind it, and
            the data underneath. Most of my projects started as a real problem, like running a classroom, tracking stock, or
            coding together, and grew into working software.
          </p>
          <p>
            I&apos;m increasingly drawn to AI and agentic systems. So far that means using Gemini and OpenAI models inside
            products I build, and I want to go deeper into systems that can plan and act on their own.
          </p>
          <p>
            When I get stuck, I break the problem into the smallest piece I can test, get a working version in front of someone,
            and improve it from what I learn.
          </p>
        </Reveal>

        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
          {facts.map((f, i) => (
            <Reveal key={f.title} delay={i * 80}>
              <Spotlight className="h-full rounded-2xl p-6">
                <f.icon className="h-5 w-5 text-electric" aria-hidden="true" />
                <h3 className="mt-5 font-display text-lg font-medium tracking-tight">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-dim">{f.text}</p>
              </Spotlight>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
