"use client";

import Image from "next/image";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function Gallery({ images, title, mobile }: { images: string[]; title: string; mobile?: boolean }) {
  const [i, setI] = useState(0);
  const go = (d: number) => setI((v) => (v + d + images.length) % images.length);

  return (
    <div
      role="group"
      aria-roledescription="carousel"
      aria-label={`${title} screenshots`}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(1);
        if (e.key === "ArrowLeft") go(-1);
      }}
    >
      <div className={cn("relative overflow-hidden rounded-2xl border border-line-strong bg-raised", mobile ? "mx-auto aspect-[9/16] max-w-[320px]" : "aspect-[2.05/1]")}>
        <Image
          key={images[i]}
          src={images[i]}
          alt={`${title} screenshot ${i + 1} of ${images.length}`}
          fill
          priority={i === 0}
          sizes="(min-width: 1024px) 70vw, 100vw"
          className={mobile ? "object-contain" : "object-cover object-top"}
        />
        {images.length > 1 && (
          <>
            <button type="button" onClick={() => go(-1)} aria-label="Previous screenshot" className="absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-line-strong bg-ink/70 backdrop-blur transition-colors hover:bg-ink">
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button type="button" onClick={() => go(1)} aria-label="Next screenshot" className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-line-strong bg-ink/70 backdrop-blur transition-colors hover:bg-ink">
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>
      {images.length > 1 && (
        <div className="mt-4 flex justify-center gap-2" role="tablist" aria-label="Choose screenshot">
          {images.map((src, idx) => (
            <button
              key={src}
              type="button"
              role="tab"
              aria-selected={idx === i}
              aria-label={`Screenshot ${idx + 1}`}
              onClick={() => setI(idx)}
              className={cn("h-1.5 rounded-full transition-all duration-300", idx === i ? "w-8 bg-electric" : "w-3 bg-white/20 hover:bg-white/40")}
            />
          ))}
        </div>
      )}
    </div>
  );
}
