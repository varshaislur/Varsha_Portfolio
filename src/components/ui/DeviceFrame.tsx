import Image from "next/image";
import { cn } from "@/lib/utils";

/** Presents a screenshot as a product shot: browser chrome for web, handset for mobile. */
export function DeviceFrame({
  src,
  alt,
  label,
  mobile = false,
  priority = false,
  sizes,
  className,
}: {
  src: string;
  alt: string;
  label?: string;
  mobile?: boolean;
  priority?: boolean;
  sizes: string;
  className?: string;
}) {
  if (mobile) {
    return (
      <div className={cn("mx-auto w-[46%] max-w-[210px] rounded-[2rem] border border-line-strong bg-raised p-2 shadow-2xl shadow-black/60", className)}>
        <div className="relative aspect-[9/19.4] overflow-hidden rounded-[1.5rem] bg-ink">
          <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.03]" />
        </div>
      </div>
    );
  }
  return (
    <div className={cn("overflow-hidden rounded-xl border border-line-strong bg-raised shadow-2xl shadow-black/60", className)}>
      <div className="flex items-center gap-2 border-b border-line px-3.5 py-2.5">
        <span className="flex gap-1.5" aria-hidden="true">
          <i className="h-2 w-2 rounded-full bg-white/15" />
          <i className="h-2 w-2 rounded-full bg-white/15" />
          <i className="h-2 w-2 rounded-full bg-white/15" />
        </span>
        {label && (
          <span className="mx-auto max-w-[70%] truncate rounded-md bg-white/[0.04] px-3 py-0.5 font-mono text-[11px] text-faint">
            {label}
          </span>
        )}
      </div>
      <div className="relative aspect-[2.05/1] overflow-hidden bg-ink">
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.035]" />
      </div>
    </div>
  );
}
