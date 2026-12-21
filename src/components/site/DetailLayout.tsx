import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowUpRight, Github } from "lucide-react";
import type { ReactNode } from "react";
import { Gallery } from "./Gallery";

interface Detail {
  title: string;
  kicker?: string;
  longDescription: string;
  tags: string[];
  features: string[];
  challenges: string;
  githubUrl: string;
  liveUrl: string;
  images: string[];
  mobile?: boolean;
  /** Single wide image instead of a gallery (used for roles). */
  single?: boolean;
}

export function DetailLayout({ detail, backHref, backLabel, extra }: { detail: Detail; backHref: string; backLabel: string; extra?: ReactNode }) {
  const linkCls =
    "inline-flex items-center gap-2 rounded-full border border-line-strong px-5 py-2.5 text-sm transition-colors hover:border-fg/60 hover:bg-white/[0.04]";
  return (
    <article className="relative mx-auto max-w-6xl px-5 pb-24 pt-28 md:px-10 md:pt-36">
      <div className="ambient" aria-hidden="true" />
      <Link href={backHref} className="relative inline-flex items-center gap-2 text-sm text-dim transition-colors hover:text-fg">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> {backLabel}
      </Link>

      <header className="relative mt-8 max-w-3xl">
        {detail.kicker && <p className="mb-3 text-sm text-cyan">{detail.kicker}</p>}
        <h1 className="font-display text-4xl font-semibold leading-[1.02] tracking-[-0.04em] md:text-7xl">{detail.title}</h1>
        <div className="mt-7 flex flex-wrap gap-3">
          {detail.githubUrl && (
            <a href={detail.githubUrl} target="_blank" rel="noopener noreferrer" className={linkCls}>
              <Github className="h-4 w-4" aria-hidden="true" /> GitHub
            </a>
          )}
          {detail.liveUrl && (
            <a href={detail.liveUrl} target="_blank" rel="noopener noreferrer" className={linkCls}>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" /> Live demo
            </a>
          )}
        </div>
      </header>

      <div className="relative mt-12">
        {detail.single ? (
          <div className="relative aspect-[2.05/1] overflow-hidden rounded-2xl border border-line-strong bg-raised">
            <Image src={detail.images[0]} alt={`${detail.title}`} fill priority sizes="(min-width: 1024px) 70vw, 100vw" className="object-cover object-top" />
          </div>
        ) : (
          <Gallery images={detail.images} title={detail.title} mobile={detail.mobile} />
        )}
      </div>

      <div className="relative mt-16 grid gap-12 md:grid-cols-12">
        <div className="md:col-span-7">
          <h2 className="font-display text-2xl font-medium tracking-tight">Overview</h2>
          <p className="mt-4 text-base leading-relaxed text-dim md:text-lg">{detail.longDescription}</p>
          {detail.challenges && (
            <>
              <h2 className="mt-12 font-display text-2xl font-medium tracking-tight">Challenge</h2>
              <p className="mt-4 text-base leading-relaxed text-dim md:text-lg">{detail.challenges}</p>
            </>
          )}
          {extra}
        </div>
        <aside className="space-y-10 md:col-span-5">
          <div>
            <h2 className="font-display text-2xl font-medium tracking-tight">Highlights</h2>
            <ul className="mt-4 space-y-2.5 text-dim">
              {detail.features.map((f) => (
                <li key={f} className="flex gap-3">
                  <span className="mt-[0.7em] h-px w-3 shrink-0 bg-electric" aria-hidden="true" />
                  {f}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="font-display text-2xl font-medium tracking-tight">Built with</h2>
            <ul className="mt-4 flex flex-wrap gap-2">
              {detail.tags.map((t) => (
                <li key={t} className="rounded-full border border-line px-3 py-1 text-sm text-dim">
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </article>
  );
}
