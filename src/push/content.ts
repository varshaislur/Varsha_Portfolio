// Every word on the new site lives here. Facts come from the résumé, public code or the client.
export const person = {
  name: "Varsha Islur",
  role: "Software engineer in Pune.",
  job: "Business Technology Solutions Associate at ZS.",
  email: "varshaislur@gmail.com",
  github: "https://github.com/varshaislur",
  linkedin: "https://linkedin.com/in/varsha-islur-818060291",
  description:
    "Varsha Islur is a software engineer in Pune, working as a Business Technology Solutions Associate at ZS. She builds complete products: the interface, the API behind it and the data underneath.",
} as const;

export interface Stop {
  id: string;
  label: string;
  /** False until the stop is built, so the menu can show the whole run without dead links. */
  ready: boolean;
  /** Which text colour reads on this stop's light floor. Every dark floor uses cream. */
  text: "ink" | "cream";
  day: string;
  night: string;
  /** What the backdrop melts into higher up, by day and by night. */
  sky: [string, string];
}

export const stops: readonly Stop[] = [
  { id: "start", label: "Start", ready: true, text: "ink", day: "#a6d6f4", night: "#0a1130", sky: ["#8fa8f0", "#2a1a5e"] },
  { id: "about", label: "About", ready: true, text: "cream", day: "#d8301a", night: "#3b0b10", sky: ["#ff6a3a", "#5e1030"] },
  { id: "tools", label: "What I work with", ready: true, text: "ink", day: "#9fe0bf", night: "#04231c", sky: ["#6fc3dd", "#0a3f52"] },
  { id: "work", label: "Work", ready: true, text: "ink", day: "#ffd75e", night: "#2c1d05", sky: ["#ff9f4a", "#5a2408"] },
  { id: "path", label: "Where it led", ready: true, text: "cream", day: "#2f55e6", night: "#0a0f3c", sky: ["#7a5cf0", "#2b1a72"] },
  { id: "pushes", label: "Every push", ready: true, text: "ink", day: "#fffaf0", night: "#101331", sky: ["#ffd9b8", "#2a2560"] },
  { id: "places", label: "Mumbai to Pune", ready: true, text: "ink", day: "#5cc9c4", night: "#06262d", sky: ["#ffb98a", "#123f5c"] },
  { id: "above", label: "From above", ready: true, text: "ink", day: "#fffaf0", night: "#101331", sky: ["#ffd9b8", "#2a2560"] },
  { id: "contact", label: "Contact me", ready: true, text: "ink", day: "#c9b8f7", night: "#1a1040", sky: ["#ff9ec4", "#43206e"] },
];

export const about = [
  "I build complete products: the interface, the API behind it and the data underneath.",
  "I add AI where it makes them more useful.",
  "B.Tech in Computer Engineering, D.J. Sanghvi College, CGPA 9.2.",
] as const;

/** Six groups, one for each ball of the cradle. Everything here is on the résumé or in the code of a project. */
export const tools = [
  { name: "Front end", items: ["React", "Next.js", "React Native", "Flutter", "Tailwind CSS", "HTML & CSS"], ball: "red", ink: "cream" },
  { name: "Languages", items: ["JavaScript", "Python", "Java", "C", "Dart"], ball: "butter", ink: "ink" },
  { name: "Back end", items: ["Node.js", "Express", "Socket.io", "Firebase"], ball: "ink", ink: "cream" },
  { name: "Databases", items: ["MongoDB", "SQL", "Prisma"], ball: "cream", ink: "red" },
  { name: "AI", items: ["Gemini", "OpenAI API", "pandas", "NumPy", "Matplotlib", "BeautifulSoup"], ball: "lilac", ink: "ink" },
  { name: "Tools", items: ["Git", "GitHub", "VS Code", "Visual Studio", "Android Studio"], ball: "cobalt", ink: "cream" },
] as const;

/** The eight slabs, in order. `path` is the project's address, `id` its number in the commit history. */
export const work = [
  { id: 1, path: "educare", name: "Educare", text: "A learning platform that writes question papers with AI. Built by a team of four.", colour: "#0b7d50", ink: "cream" },
  { id: 2, path: "inventory-system", name: "Inventory System", text: "Watches stock and emails vendors. Built by a team of three, second of 40 at HackNiche 3.0.", colour: "#ff8a3c", ink: "ink" },
  { id: 8, path: "gitlytics", name: "Gitlytics", text: "A dashboard for GitHub activity that also writes READMEs with AI.", colour: "#79bdea", ink: "ink" },
  { id: 3, path: "mindlink", name: "MindLink", text: "A code editor that several people can type in at once.", colour: "#c9b8f7", ink: "ink" },
  { id: 7, path: "musicspace", name: "MusicSpace", text: "Shared rooms where listeners vote for the next song.", colour: "#ff6b57", ink: "ink" },
  { id: 4, path: "shopcart", name: "ShopCart", text: "A shop with products from Flipkart and an AI help chat. Built by a team of two.", colour: "#ffd75e", ink: "ink" },
  { id: 5, path: "unhinged", name: "Unhinged", text: "A social network for sharing posts as they happen.", colour: "#6a48e0", ink: "cream" },
  { id: 6, path: "unisphere", name: "Unisphere", text: "An app where college committees post and students follow. Built by a team of two.", colour: "#35b7d6", ink: "ink" },
] as const;

/** Oldest first. `name` and `when` are on the bridges, `text` stands beside them, and `fact` is for the facts page. */
export const path: readonly { id: string; name: string; when: string; text: string; href?: string; open?: string; fact: [name: string, text: string] }[] = [
  { id: "college", name: "D.J. Sanghvi", when: "2022 to 2026", text: "B.Tech in Computer Engineering at D.J. Sanghvi College. CGPA 9.2.", fact: ["D.J. Sanghvi College", "B.Tech in Computer Engineering. CGPA 9.2."] },
  { id: "vighnotech", name: "Vighnotech", when: "June to August 2024", text: "React Native developer. Worked on Wealthify, an app for keeping track of investments.", href: "/experience/2", open: "Open role", fact: ["Vighnotech", "React Native developer. Worked on Wealthify, an app for keeping track of investments."] },
  { id: "unicode", name: "Unicode", when: "June 2024 to May 2025", text: "React Native mentor to seven students.", href: "/experience/3", open: "Open role", fact: ["Unicode", "React Native mentor to seven students."] },
  { id: "micron", name: "Micron", when: "January to February 2025", text: "Web developer at Micron Instruments. Built the site for their solar trackers, MicronSolar.", href: "/experience/1", open: "Open role", fact: ["Micron Instruments", "Web developer. Built the site for their solar trackers, MicronSolar."] },
  { id: "hackniche", name: "HackNiche 3.0", when: "March 2025", text: "Second of 40 teams, with the Inventory System.", href: "/work/inventory-system", open: "Open project", fact: ["HackNiche 3.0", "Second of 40 teams, with the Inventory System."] },
  { id: "zs", name: "ZS", when: "Since 27 July 2026", text: "Business Technology Solutions Associate. This one is still standing.", fact: ["ZS", "Business Technology Solutions Associate."] },
];
