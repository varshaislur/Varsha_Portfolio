"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { ArrowDown, Download } from "lucide-react";
import { profile } from "@/data/profile";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Parallax } from "@/components/ui/Parallax";
import { Magnetic } from "@/components/ui/Magnetic";

// The 3D scene is code-split and only mounted on the client.
const HeroScene = dynamic(() => import("./HeroScene"), { ssr: false });

export function Hero() {
  const [density, setDensity] = useState(1);
  useEffect(() => {
    const small = window.matchMedia("(max-width: 767px)").matches;
    const lowCores = (navigator.hardwareConcurrency ?? 8) <= 4;
    setDensity(small ? 0.6 : lowCores ? 0.75 : 1);
  }, []);

  return (
    <section id="home" className="relative flex min-h-[100svh] items-center overflow-hidden">
      <Parallax />
      <div className="ambient" aria-hidden="true" />
      <div className="aurora" aria-hidden="true" />
      <div className="grid-lines plx-back absolute inset-0" aria-hidden="true" />

      {/* 3D centerpiece */}
      <div className="scene-in pointer-events-none absolute right-[-22%] top-[10%] aspect-square w-[105%] md:right-[-6%] md:top-1/2 md:w-[min(62%,100svh)] md:-translate-y-1/2 lg:right-0">
        <div className="float-slow plx-front h-full w-full">
          <HeroScene density={density} className="h-full w-full" />
        </div>
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-transparent md:bg-gradient-to-r md:from-ink md:via-ink/30 md:to-transparent" aria-hidden="true" />

      <div className="plx-text relative mx-auto w-full max-w-7xl px-5 pb-16 pt-32 md:px-10">
        <p className="rise font-mono text-sm text-dim" style={{ "--d": 0 } as React.CSSProperties}>
          Hi, I&apos;m
        </p>
        <h1
          className="rise mt-3 font-display text-[clamp(3.4rem,10.5vw,9rem)] font-semibold leading-[0.92] tracking-[-0.045em]"
          style={{ "--d": 120 } as React.CSSProperties}
        >
          Varsha
          <br />
          Islur
        </h1>
        <p className="rise mt-6 font-display text-xl tracking-tight text-fg md:text-2xl" style={{ "--d": 260 } as React.CSSProperties}>
          {profile.title}
        </p>
        <p className="rise mt-4 max-w-md text-base leading-relaxed text-dim md:text-lg" style={{ "--d": 380 } as React.CSSProperties}>
          {profile.tagline}
        </p>

        <div className="rise mt-9 flex flex-wrap items-center gap-3" style={{ "--d": 500 } as React.CSSProperties}>
          <Magnetic>
            <ButtonLink href="/#projects">
              Explore My Work <ArrowDown className="h-4 w-4 transition-transform group-hover:translate-y-0.5" aria-hidden="true" />
            </ButtonLink>
          </Magnetic>
          <Magnetic>
            <ButtonLink href="/#contact" variant="outline">
              Let&apos;s Connect
            </ButtonLink>
          </Magnetic>
          <ButtonLink href={profile.resume} variant="ghost" download>
            <Download className="h-4 w-4" aria-hidden="true" /> Resume
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
