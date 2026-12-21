export interface Skill {
  name: string;
  icon: "frontend" | "backend" | "languages" | "databases" | "ai" | "tools";
  items: string[];
}

// Every item is listed on the résumé or used in a portfolio project.
export const skills: Skill[] = [
  { name: "Frontend Development", icon: "frontend", items: ["React", "Next.js", "React Native", "Flutter", "Tailwind CSS", "HTML/CSS"] },
  { name: "Backend Development", icon: "backend", items: ["Node.js", "Express", "Prisma", "Socket.io", "Firebase"] },
  { name: "Programming Languages", icon: "languages", items: ["JavaScript", "Python", "Java", "C", "Dart", "SQL"] },
  { name: "Databases", icon: "databases", items: ["MongoDB", "SQL", "Prisma"] },
  { name: "AI / Machine Learning", icon: "ai", items: ["Gemini AI", "OpenAI API", "pandas", "NumPy", "Matplotlib", "BeautifulSoup"] },
  { name: "Developer Tools", icon: "tools", items: ["Git", "GitHub", "VS Code", "Visual Studio", "Android Studio"] },
];
