import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[70svh] max-w-3xl flex-col justify-center px-5 pt-24 md:px-10">
      <h1 className="font-display text-5xl font-semibold tracking-[-0.04em] md:text-7xl">Page not found.</h1>
      <p className="mt-5 text-dim">That page doesn&apos;t exist, but the rest of the portfolio does.</p>
      <Link href="/" className="mt-8 w-fit rounded-full bg-fg px-6 py-3 text-sm font-medium text-ink">
        Back to home
      </Link>
    </div>
  );
}
