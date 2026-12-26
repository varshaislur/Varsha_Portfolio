# Redesign proposal: the portfolio as an exam paper

**Status: not going ahead, 25 December 2026.** This concept and the two alternatives below were turned down because each one hung on a single project. The site now follows [One Push](superpowers/specs/2026-12-26-one-push-design.md) instead. Do not build from this page. It stays for its research, risks and questions for Varsha.

## The idea

You open a sealed exam paper. Varsha's projects are the answers, all the working is shown, and you hold the red pen.

![Sketch of the cover: Varsha Islur in very large black type on green exam paper, crossed by a fine engraved pattern, with a choice of 1, 3 or 10 minutes and a strip that says Break the seal to begin](redesign/cover.webp)

## Why it fits Varsha

1. **Varsha's lead project already does this.** Educare sets question papers and marks answer sheets. Its evaluator scores each answer out of five, writes feedback and adds up a total, and its database keeps `marks` and `remarks` for every submission. On this site the visitor does what Educare does for a teacher.
2. **Varsha teaches.** Varsha has mentored seven students in React Native.
3. **The visitor is already an examiner.** Someone hiring opens a portfolio to judge it in a few minutes. This gives them the tools for the job they came to do.
4. **The projects are better in use than in screenshots.** An exam answer needs a labelled diagram and working, so each project becomes something to operate: a queue to vote on, a panel to turn, a paper to set.
5. **It is cheap to run and hard to break.** Plain pages, no 3D download, no database, no server to keep awake.

The current site is well made, but black with a violet glow is what a great many developer portfolios look like. Nothing in it belongs to Varsha alone.

Three web searches found no other portfolio built this way. The nearest was [an exam-practice app](https://github.com/czhang06/learnio-v2/pull/15).

## How a visit goes

The cover asks one thing: how long do you have?

| Choice | What opens |
|---|---|
| 1 minute | The facts and the résumé |
| 3 minutes | The three best answers |
| 10 minutes | All six, with diagrams and working |

Each answer can be given up to five marks, a tick or a remark. The last page shows the total and offers three things: invite Varsha to interview, send Varsha the marked paper, or download the résumé.

![Sketch of question 3 about Educare: the problem as a headline, a working question setter on the right, a labelled diagram of how Educare sets and marks papers, and a visitor's red marks](redesign/question.webp)

![Three phone sketches: the cover in blue, the solar tracker question in green, and the closing page in dark blue with a total of 27 out of 30](redesign/phones.webp)

## Where today's content goes

| Now | Becomes |
|---|---|
| Hero | The sealed cover |
| About, skills, timeline | Section A: short answers |
| Featured projects | Section B: six long answers |
| Project pages | The full written answer, one page each |
| Remaining projects | Rough work, at the back |
| Contact | The viva: the spoken exam that follows a written one |

## The six questions

What each figure shows comes from reading that project's code.

| | Project | The question | What you can operate | What the project really does |
|---|---|---|---|---|
| 1 | Inventory system, second of 40 teams at HackNiche 3.0 | A shop runs out of its best seller on Saturday. Warn the supplier on Thursday. | Sell stock down and watch the email write itself, once | Emails when stock falls below half its alert level, then marks it as sent |
| 2 | MindLink | Two people type in the same file at the same moment. Whose version wins? | Type in two editors, see one overwrite the other, then switch the fix on | Sends the whole file on every change, so the last one wins |
| 3 | Educare | A teacher has a folder of notes, one evening, and a class that learns at different speeds. Set them a fair paper. | Set a question and answer it | Turns a teacher's files into questions with four options and one answer |
| 4 | MusicSpace | Forty people, one speaker. Decide what plays next. | Vote, end the song, see what follows | One vote each, enforced by the database. The most-voted song plays next |
| 5 | Solar tracker, Micron Instruments | Keep a solar panel facing the sun, all day, without looking at it. | Drag the hour and the panels turn | The sun's real position over Mumbai, and the tracker's published limit of 60° each way |
| 6 | Unisphere **or** Gitlytics | Answer one of the two | To be decided after reading both | To be read |

Question 2 shows a weakness on purpose. An engineer who sees the flaw, the reason and the fix learns more than one who sees a perfect demo.

## The look

A real question booklet: tinted stock, one ink, heavy condensed type, and the fine engraved pattern printed on certificates to make them hard to copy. That pattern is drawn from Varsha's own work, with one ring per project and more petals for a larger stack.

| | Paper | Page | Print | Text |
|---|---|---|---|---|
| Set A, green | `#cbe4d2` | `#f4faf4` | `#0b5b3c` | `#0d1510` |
| Set B, blue | `#c6daf1` | `#f3f8fe` | `#1b3f86` | `#0c1322` |
| Set C, dark | `#17214a` | `#1d2958` | `#a9bff7` | `#eef2ff` |

Real papers come in sets, so the colour theme does too. Set C is the dark mode. All text and print colours above pass the 4.5:1 contrast rule.

**Red belongs to the visitor.** It appears only where they have marked something: `#dc1f1f` for strokes and large numerals, `#b80f0f` for small text, `#ff6257` on dark.

Type is [Anek Latin](https://fonts.google.com/specimen/Anek+Latin), drawn by Ek Type in Mumbai, with [Tiro Devanagari Hindi](https://fonts.google.com/specimen/Tiro+Devanagari+Hindi) for reading text. Both are free to use.

## Rules that keep it professional

- **Nothing stands between the visitor and the work.** The seal, the pen and the clock are optional. Every answer is in the page from the start, for people and for search engines.
- **No fake loading.** The current intro covers the page for about two seconds and loads nothing. The new site has none.
- **The pen is never required.** Marks are buttons that work by touch and keyboard. On a phone, dragging always scrolls, so ticks are taps.
- **Every figure has a still version** and a plain description.
- **Every claim is true and credited.** A site that asks to be marked has to be right, and team projects say what Varsha did.
- **Educare's dyslexia-friendly font switch comes along.** It is one of the best things in that project.

## The other two directions

| | In favour | Against |
|---|---|---|
| **Follow the sun.** The whole site is lit by the real sun over Mumbai, with a field of solar trackers turning through the day | The most cinematic of the three, and we found no portfolio like it | It makes one two-month role the whole identity and leaves out AI, teaching and most projects. It works better as question 5 |
| **The shared room.** Visitors see each other's cursors and use the site together | Three of the projects open with a join code | Already done, and done well: [Bar Madden's](https://barmadden.com) is a whole illustrated city that visitors walk through together, and [three](https://github.com/Naresh-Khatri/3d-portfolio) [others](https://github.com/Devollox/modern-portfolio) [we found](https://dev.to/el1fe/how-i-built-a-portfolio-that-makes-recruiters-actually-stop-and-look-1e3n) show live cursors. It also needs a live server, and most visitors would find the room empty |

## What the best portfolios taught us

- [Elliott Mangham](https://elliott.mangham.dev) puts a dense table of facts first. Ours is Section A.
- [Wodniack](https://wodniack.dev) gets its force from one ink on one ground. So does an exam paper.
- [Caffè Design](https://caffe.design) is a place, not a page. The format can carry the idea.
- [Podium](https://podium.global) was Site of the Day in June 2026. Today it shows only a "payment required" notice from its host. A portfolio should not depend on a service that can lapse.

## Risks

| Risk | Answer |
|---|---|
| It reads as schoolwork | The visitor is the examiner, not the pupil. No notebook lines, doodles or handwriting fonts |
| The idea gets in the way of hiring | The one-minute path and the résumé are on the first screen |
| "Viva" is unfamiliar outside India and the UK | The button says "Invite Varsha to interview" |
| Being marked invites scrutiny | That is the point, and it is why the facts come first in the plan |

## The plan

The site stays one Next.js app on the same hosting. No new packages are planned.

| Step | What happens | Done when |
|---|---|---|
| 1. Facts | Varsha answers the list below | Each question has a true answer, Varsha's part in it, and one thing Varsha would change |
| 2. Foundation | Colours, type, cover, question layout. Project addresses become names, such as `/projects/educare`, and the numbered ones redirect | The cover and one full question work on phone and desktop, even with scripts off |
| 3. The whole paper | Section A, six questions, rough work, the three reading times | Every fact on the old site has a new home or was dropped on purpose |
| 4. The pen | Marks, ticks, remarks and a running total, kept only on the visitor's device | The paper can be marked by keyboard alone, and by touch without blocking the scroll |
| 5. The figures | One at a time: question setter, tracker, song queue, stock alert, two editors | Each works, has a still version, and is checked against its project's code |
| 6. The end | Total, invitation, marked paper by email, a print version that works as a CV. The mail form gets a spam trap and a sending limit | A test paper arrives with its marks |
| 7. Launch | Share image, sitemap, accessibility and speed checks, then the switch | The limits below hold on a preview of the real site |

Step 2 can start before step 1 is finished, using placeholders. Step 3 cannot. The site can launch with two or three figures and gain the rest later.

**Limits to hold:** text visible on first paint, no more JavaScript on the home page than today, figures loaded only when reached, no console errors, and the whole paper usable by keyboard.

## What we need from Varsha

1. What are you doing now, and does the Unicode mentoring continue?
2. For each team project: how many people, and what was your part?
3. Which three projects should a visitor see if they only see three?
4. For each of the six: one thing you would do differently today.
5. Was the RS-485 reader (`Modbus`) built for Micron Instruments, and may we show it?
6. An up-to-date résumé.
7. A domain name, if you want one.
