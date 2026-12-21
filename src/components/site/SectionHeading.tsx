import type { ReactNode } from "react";
import { Reveal } from "@/components/ui/Reveal";

export function SectionHeading({ title, intro }: { title: string; intro?: ReactNode }) {
  return (
    <Reveal className="mb-12 max-w-2xl md:mb-16">
      <h2 className="font-display text-4xl font-semibold leading-[1.02] tracking-[-0.035em] md:text-6xl">{title}</h2>
      {intro && <p className="mt-5 max-w-lg text-base leading-relaxed text-dim md:text-lg">{intro}</p>}
    </Reveal>
  );
}
