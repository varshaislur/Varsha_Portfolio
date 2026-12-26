import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Navbar } from "@/components/site/Navbar";
import { Footer } from "@/components/site/Footer";
import { profile } from "@/data/profile";
import "./globals.css";

const display = localFont({
  src: [
    { path: "../../fonts/InterDisplay-Medium.woff", weight: "500" },
    { path: "../../fonts/InterDisplay-SemiBold.woff", weight: "600" },
  ],
  variable: "--f-display",
  display: "swap",
});

const body = localFont({
  src: [
    { path: "../../fonts/Inter-Regular.woff", weight: "400" },
    { path: "../../fonts/Inter-Medium.woff", weight: "500" },
  ],
  variable: "--f-body",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: `${profile.name} | ${profile.title}`, template: `%s | ${profile.name}` },
  description: profile.siteDescription,
  authors: [{ name: profile.name, url: profile.github }],
  keywords: ["Varsha Islur", "software engineer", "AI", "React", "Next.js", "Node.js", "React Native", "portfolio"],
  openGraph: {
    type: "website",
    title: `${profile.name} | ${profile.title}`,
    description: profile.siteDescription,
    siteName: `${profile.name} Portfolio`,
  },
  twitter: { card: "summary", title: `${profile.name} | ${profile.title}`, description: profile.siteDescription },
};

export const viewport: Viewport = { themeColor: "#050408", colorScheme: "dark" };

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: profile.name,
  jobTitle: "Software Engineer",
  email: `mailto:${profile.email}`,
  sameAs: [profile.github, profile.linkedin],
  alumniOf: "D.J. Sanghvi College of Engineering",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body className="grain">
        <noscript>
          <style>{`.reveal,.rise,.scene-in{opacity:1!important;transform:none!important;animation:none!important}.loader{display:none!important}`}</style>
        </noscript>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[110] focus:rounded-full focus:bg-fg focus:px-4 focus:py-2 focus:text-ink">
          Skip to content
        </a>
        <div className="loader" aria-hidden="true">
          <div className="flex flex-col items-center">
            <span className="font-display text-2xl font-semibold tracking-tight">VI</span>
            <span className="loader-bar" />
          </div>
        </div>
        <Navbar />
        <main id="main">{children}</main>
        <Footer />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </body>
    </html>
  );
}
