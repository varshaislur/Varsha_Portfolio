export interface JourneyItem {
  id: string;
  kind: "work" | "mentor" | "education" | "milestone";
  period: string;
  title: string;
  org: string;
  summary: string;
  href?: string;
  hrefLabel?: string;
}

// Newest first. Everything here comes from the résumé and existing portfolio content.
export const journey: JourneyItem[] = [
  {
    id: "unicode",
    kind: "mentor",
    period: "Jun 2024 – Present",
    title: "React Native Mentor",
    org: "Unicode",
    summary: "Mentoring seven students in React Native, from project structure to debugging.",
    href: "/experience/3",
    hrefLabel: "Role details",
  },
  {
    id: "hackniche",
    kind: "milestone",
    period: "Mar 2025",
    title: "Second place, HackNiche 3.0",
    org: "Hackathon, 40 teams",
    summary: "Won second place with an AI-powered inventory system that predicts stock needs and alerts vendors.",
    href: "/projects/2",
    hrefLabel: "See the project",
  },
  {
    id: "micron",
    kind: "work",
    period: "Jan 2025 – Feb 2025",
    title: "Web Developer",
    org: "Micron Instruments",
    summary: "Built MicronSolar, a React product site for solar trackers with animations and integrated user manuals.",
    href: "/experience/1",
    hrefLabel: "Role details",
  },
  {
    id: "vighnotech",
    kind: "work",
    period: "Jun 2024 – Aug 2024",
    title: "React Native Developer",
    org: "Vighnotech",
    summary: "Worked on Wealthify, a mobile app for tracking investments with personalized financial advice.",
    href: "/experience/2",
    hrefLabel: "Role details",
  },
  {
    id: "djsce",
    kind: "education",
    period: "2022 – 2026",
    title: "B.Tech, Computer Engineering",
    org: "D.J. Sanghvi College of Engineering",
    summary: "CGPA 9.2.",
  },
];
