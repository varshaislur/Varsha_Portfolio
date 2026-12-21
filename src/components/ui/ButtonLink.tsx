import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const base =
  "group inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-medium transition-colors duration-300";

const variants = {
  primary: "bg-[#4b12e0] text-white shadow-[0_0_28px_rgba(109,59,255,0.55)] hover:bg-[#5d24f5]",
  outline: "border border-line-strong text-fg hover:border-fg/60 hover:bg-white/[0.04]",
  ghost: "text-dim hover:text-fg",
} as const;

export function ButtonLink({
  href,
  variant = "primary",
  children,
  className,
  external,
  download,
}: {
  href: string;
  variant?: keyof typeof variants;
  children: ReactNode;
  className?: string;
  external?: boolean;
  download?: boolean;
}) {
  const cls = cn(base, variants[variant], className);
  if (external || download || href.startsWith("mailto:")) {
    return (
      <a
        href={href}
        className={cls}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        {...(download ? { download: true } : {})}
      >
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={cls}>
      {children}
    </Link>
  );
}
