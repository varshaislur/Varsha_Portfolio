import { Hero } from "@/components/site/Hero";
import { SkillMarquee } from "@/components/site/SkillMarquee";
import { About } from "@/components/site/About";
import { Skills } from "@/components/site/Skills";
import { Projects } from "@/components/site/Projects";
import { Experience } from "@/components/site/Experience";
import { Contact } from "@/components/site/Contact";

export default function Home() {
  return (
    <>
      <Hero />
      <SkillMarquee />
      <About />
      <Skills />
      <Projects />
      <Experience />
      <Contact />
    </>
  );
}
