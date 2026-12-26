import { work } from "./content";

// Everything a project page says. Each fact was checked against the project's own public code.
export interface Shot {
  src: string;
  w: number;
  h: number;
  /** Under the picture. */
  title: string;
  alt: string;
}
interface Words {
  /** The dark floor, and what the backdrop melts into higher up, by day and by night. */
  night: string;
  sky: [string, string];
  /** What it is, in one sentence. */
  line: string;
  code: string;
  live?: string;
  facts: { title: string; text: string }[];
  closer: { title: string; text: string };
  /** Who built it, when it was a team. */
  team?: string;
  shots: Shot[];
}

const words: Partial<Record<(typeof work)[number]["path"], Words>> = {
  educare: {
    night: "#05261a",
    sky: ["#0a5c88", "#0d4b5c"],
    line: "A learning platform that turns a teacher's own notes into a question paper.",
    code: "https://github.com/varshaislur/Educare",
    facts: [
      { title: "Papers from notes", text: "A teacher adds documents or pictures. Gemini reads them and writes the questions, each with four options and one right answer." },
      { title: "Answer sheets, marked", text: "Two PDFs go in: the answer key and what a student wrote. Every answer comes back with marks out of five and advice on how to do better." },
      { title: "A code for every team", text: "A teacher makes a team and shares its code. Students join with it, and hand in their work before the deadline closes." },
      { title: "A font for dyslexic readers", text: "One button in the student's menu puts the whole site into OpenDyslexic, a typeface made to be easier to read with dyslexia." },
    ],
    closer: {
      title: "How an answer gets its marks",
      text: "Both papers are cut into numbered answers, and answer three is always held against answer three, whatever order they were written in. A missing one counts as no answer. Gemini then gives up to five marks for what each one says, not for how it is worded.",
    },
    team: "Built by a team of four",
    shots: [
      { src: "/images/V_educare2.png", w: 1891, h: 901, title: "A question paper, written", alt: "The question paper generator with three finished questions. The right option of each is marked green." },
      { src: "/images/V_educare6.png", w: 1888, h: 903, title: "A learning path", alt: "The learning path generator showing seven steps for learning machine learning." },
      { src: "/images/V_educare.png", w: 1894, h: 899, title: "The student's page", alt: "The student dashboard with four teams, sample scores and a chart of performance." },
      { src: "/images/V_educare4.png", w: 1890, h: 877, title: "Making a team", alt: "The page where a teacher names a team and gets its code." },
      { src: "/images/V_educare7.png", w: 1903, h: 889, title: "Teacher or student", alt: "The first page: a drawing of a teacher on the left, a student on the right." },
    ],
  },
  "inventory-system": {
    night: "#33170a",
    sky: ["#ff5a5f", "#6b1f3a"],
    line: "A stock system that sends a warning before a shelf runs empty.",
    code: "https://github.com/varshaislur/InventoryManagement",
    live: "https://codeblooded-hackniche3.vercel.app",
    facts: [
      { title: "A warning in good time", text: "Every item has a level set for it. When less than half of that is left, the system sends an email about it." },
      { title: "Scan it, then ship it", text: "Scanning a product's QR code brings up its price and stock. It won't let anyone ship more than there is." },
      { title: "Oldest first or newest first", text: "A simulator takes stock out both ways, FIFO and LIFO, and works out what each one costs." },
      { title: "Advice from past orders", text: "Gemini reads two years of sample orders, and says when each product is busiest and when to buy more." },
    ],
    closer: {
      title: "One warning, never two",
      text: "An item below half of its level gets one email, and is then marked as sent. The check skips anything with that mark, and its reorder button changes to Email Sent. The three items here are the ones in the project's own sample data.",
    },
    team: "Built by a team of three, second of 40 at HackNiche 3.0",
    shots: [
      { src: "/images/ivm2.png", w: 1912, h: 895, title: "The warehouse", alt: "The warehouse dashboard with total products, stock value and recent orders." },
      { src: "/images/ivm3.png", w: 1721, h: 906, title: "Stock over time", alt: "A chart of stock levels for several products over the months." },
    ],
  },
  gitlytics: {
    night: "#081a38",
    sky: ["#9a8cf5", "#2a1f78"],
    line: "Paste a GitHub link and see how a project came together. It can write the README too.",
    code: "https://github.com/varshaislur/Gitlytics",
    live: "https://gitlytics-three.vercel.app",
    facts: [
      { title: "The latest 100 commits", text: "Paste a repository's link and its commits come up newest first, each with its message, author and date." },
      { title: "A repository at a glance", text: "Stars, forks, watchers, open issues, language, size and licence sit together on one page." },
      { title: "People as well", text: "Type a username to see that person's profile and recent repositories, with a summary by Gemini." },
      { title: "The city is real", text: "Those blocks are the 79 commits of Educare, by the hour. 69 of them landed between 10 am on 1 March 2025 and 9 the next morning." },
    ],
    closer: {
      title: "A README from seven kinds of file",
      text: "It looks through a repository for the files that say how a project is built, from package.json to Gemfile. It reads the start of each one it finds, and Gemini writes the README from that, with a live preview beside it.",
    },
    shots: [
      { src: "/images/githubstats2.png", w: 1884, h: 913, title: "A repository, analysed", alt: "The repository page with counts of stars, forks and watchers, and a list of commits." },
      { src: "/images/githubstats4.png", w: 1895, h: 904, title: "The README writer", alt: "The README generator, with a box for a repository link." },
      { src: "/images/githubstats3.png", w: 1894, h: 900, title: "The live preview", alt: "A finished README shown the way GitHub would show it." },
      { src: "/images/githubstats5.png", w: 1898, h: 902, title: "A profile, summed up", alt: "The profile analyser showing a person's details and repositories." },
      { src: "/images/githubstats.png", w: 1549, h: 846, title: "The first page", alt: "The Gitlytics home page." },
    ],
  },
  mindlink: {
    night: "#1a1042",
    sky: ["#ff9ec4", "#43206e"],
    line: "A code editor for several people at once. What one types, everyone sees.",
    code: "https://github.com/varshaislur/MindLink",
    live: "https://mind-link-eight.vercel.app",
    facts: [
      { title: "A room for the work", text: "Someone makes a room and shares its ID. Anyone who pastes it in is writing in the same file." },
      { title: "Letter by letter", text: "Every change goes to everyone else in the room as it is typed, over Socket.IO." },
      { title: "Run it right there", text: "The code runs from the page in six languages: JavaScript, TypeScript, Python, Java, C# and PHP. The output shows beside it." },
      { title: "Who is here", text: "A list shows everyone in the room, and a message appears when a person joins or leaves." },
    ],
    closer: {
      title: "Joining late, missing nothing",
      text: "The server never keeps the code. When somebody new comes in, the people already in the room send over everything they have so far, so the newcomer starts with the whole file and not an empty page.",
    },
    shots: [
      { src: "/images/mindlink2.png", w: 1912, h: 904, title: "The editor", alt: "The shared code editor, with the people in the room listed at the side." },
      { src: "/images/mindlink3.png", w: 1906, h: 926, title: "Code, run", alt: "The editor with the output of a program shown beside the code." },
      { src: "/images/mindlink1.png", w: 1842, h: 860, title: "Joining a room", alt: "The first page, with boxes for a room ID and a name." },
    ],
  },
  musicspace: {
    night: "#380d18",
    sky: ["#ffb04f", "#6b1c4f"],
    line: "A shared queue for a room full of people, where votes decide the next song.",
    code: "https://github.com/varshaislur/MusicSpace",
    facts: [
      { title: "A space for everyone", text: "Someone makes a space and gives out its code. People who join with it can add songs and vote." },
      { title: "Songs from a link", text: "Paste a YouTube link and the song joins the queue, with its title and the name of whoever added it." },
      { title: "Most votes plays next", text: "When a song ends, the one with the most votes starts. The finished one leaves the queue, and its votes go with it." },
      { title: "Members only", text: "Someone who hasn't joined a space can't see its songs, add to them or vote on them." },
    ],
    closer: {
      title: "One vote each",
      text: "The database has room for one vote per person and song, and no more. Voting for the same song again takes your vote back, so nobody can push a favourite to the top alone.",
    },
    shots: [
      { src: "/images/musicspace6.png", w: 1893, h: 913, title: "Up next", alt: "The queue of songs, each with its votes." },
      { src: "/images/musicspace5.png", w: 1882, h: 920, title: "How it works", alt: "The page that explains spaces, songs and votes in steps." },
      { src: "/images/musicspace-join.png", w: 1900, h: 836, title: "Joining a space", alt: "The page where a person makes a space, or joins one with its code." },
    ],
  },
  shopcart: {
    night: "#2c1d05",
    sky: ["#ff8f5a", "#5a2408"],
    line: "Phones from two online shops in one place, to filter, compare and put in a trolley.",
    code: "https://github.com/varshaislur/loc6.0",
    live: "https://shopcart-ecru.vercel.app",
    facts: [
      { title: "Two shops, one list", text: "Phones from Flipkart and Vijay Sales sit side by side, each with its price and the shop it came from." },
      { title: "Down to the right one", text: "Narrow the list by shop, brand, storage and price, search by name, or put the cheapest first." },
      { title: "Three at a time", text: "Up to three phones can be set next to each other to compare." },
      { title: "Someone to ask", text: "A chat answers questions about the phones. It runs on Gemini." },
    ],
    closer: {
      title: "From a web page to a row",
      text: "A Python script opens a product's page and picks out what matters: its name, its stars, its price. Each lands in its own column of a plain file, which a small server reads out to whoever asks for it.",
    },
    team: "Built by a team of two",
    shots: [
      { src: "/images/shopcart2.png", w: 1912, h: 907, title: "The store", alt: "The store page with filters for shop, price, brand and storage above rows of phones." },
      { src: "/images/shopcart3.png", w: 1902, h: 904, title: "The chat", alt: "A chat in which the assistant is asked to compare Samsung products." },
      { src: "/images/shopcart1.png", w: 1902, h: 896, title: "The first page", alt: "The ShopCart home page with a search box." },
    ],
  },
  unhinged: {
    night: "#160f3d",
    sky: ["#e05ac0", "#43107a"],
    line: "A social network where people post what is on their mind, to friends and to everybody else.",
    code: "https://github.com/varshaislur/Unhinged",
    facts: [
      { title: "Words first", text: "A post needs something written in it. A picture can go with it, but doesn't have to." },
      { title: "Talking back", text: "People can like a post, comment on it, reply to comments and like the replies." },
      { title: "Finding people", text: "There is a search, a list of suggested friends, and friend requests to accept or turn down." },
      { title: "A real address", text: "Signing up sends a link by email. It confirms the account, and stops working after an hour." },
    ],
    closer: {
      title: "Friends first",
      text: "The home page puts posts by your friends at the top, and everyone else's below them. Nobody disappears from it. They just wait their turn.",
    },
    shots: [{ src: "/images/unhinged1.png", w: 1558, h: 899, title: "The home page", alt: "The Unhinged home page with posts in the middle, and friends and requests at the sides." }],
  },
  unisphere: {
    night: "#04253a",
    sky: ["#7a8cf5", "#123f7c"],
    line: "A phone app for college life, where the committees you follow tell you what's on.",
    code: "https://github.com/varshaislur/Unisphere",
    facts: [
      { title: "Only what you follow", text: "The home feed holds posts from the committees a student follows, newest first, and nothing else." },
      { title: "Find a committee", text: "Every committee has a profile, and students choose which ones to follow." },
      { title: "A like gets noticed", text: "When someone likes a post, whoever wrote it gets a notification." },
      { title: "Two kinds of phone", text: "It is written in React Native with Expo, so one set of code covers Android and iPhone." },
    ],
    closer: {
      title: "Who gets to post",
      text: "Before the server saves a post, it looks at who is asking. A committee gets through. For anyone else the answer is 403, with the words “Only committee members can post”.",
    },
    team: "Built by a team of two",
    shots: [
      { src: "/images/unisphere.png", w: 419, h: 904, title: "The feed", alt: "The feed on a phone, with stories at the top and a post below them." },
      { src: "/images/unisphere2.png", w: 420, h: 906, title: "Finding committees", alt: "A search screen listing committees, each with buttons to follow it or see its profile." },
    ],
  },
};

export type Project = (typeof work)[number] & Words;
/** The projects whose worlds are finished, in the order of the slabs. */
export const projects: readonly Project[] = work.flatMap((w) => (words[w.path] ? [{ ...w, ...words[w.path]! }] : []));
export const projectAt = (path: string) => projects.find((p) => p.path === path)!;
/** The one whose slab is waiting at the bottom of the page. */
export const next = (path: string) => projects[(projects.findIndex((p) => p.path === path) + 1) % projects.length];
