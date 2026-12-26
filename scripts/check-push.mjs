// Checks the new site in a real browser, in the situations that are easy to break.
//   npm run build && npx next start -p 3106     then     npm run check:push
// Add words to run only the checks whose names contain them: npm run check:push -- work menu
// Uses the Chrome that is already installed. PUSH_URL changes the address.
import { chromium } from "playwright-core";

const url = process.env.PUSH_URL ?? "http://localhost:3106/push";
const work = (name) => new URL(`/work/${name}?check`, url).href;
const wide = { width: 1280, height: 720 }, phone = { width: 390, height: 780 };
const gpu = ["--ignore-gpu-blocklist", ...(process.platform === "win32" ? ["--use-angle=d3d11"] : [])];
const browser = await chromium.launch({ channel: "chrome", args: gpu });
let failed = 0;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function check(name, options, test, address = `${url}?check`) {
  const context = await browser.newContext({ viewport: wide, ...options, expect: undefined, script: undefined, flat: undefined }), page = await context.newPage(), problems = [];
  page.on("pageerror", (e) => problems.push(e.message));
  // `options.expect` is an error the check causes on purpose.
  page.on("console", (m) => options.expect?.test(m.text()) ? 0 : m.type() === "error" || /GL_INVALID|could not start/.test(m.text()) ? problems.push(m.text().slice(0, 160)) : 0);
  const is = (what, ok, seen) => ok || problems.push(`${what} (saw ${JSON.stringify(seen)})`);
  const state = () => page.evaluate(() => ({ ...window.__push.events, ...window.__push.state(), stop: document.documentElement.dataset.stop, copy: document.querySelector("[data-open]")?.id, stops: document.querySelectorAll(".stop").length }));
  const until = async (what, ok, ms = 9000) => {
    const end = Date.now() + ms;
    let s = await state();
    while (!ok(s) && Date.now() < end) {
      await sleep(50);
      s = await state();
    }
    is(what, ok(s), { R: s.R, want: s.want, stop: s.stop, copy: s.copy, dark: s.dark, wave: s.wave });
    return s;
  };
  if (options.script) await page.addInitScript(options.script);
  try {
    await page.goto(address);
    if (options.javaScriptEnabled !== false && !options.flat) await page.waitForSelector("canvas[data-on]", { timeout: 30000 });
    await test({ page, is, state, until });
  } catch (e) {
    problems.push(e.message.split("\n")[0]);
  }
  failed += problems.length;
  console.log(problems.length ? `FAIL  ${name}\n      ${problems.join("\n      ")}` : `ok    ${name}`);
  await context.close();
}
const scroll = (page, screens) => page.evaluate((k) => scrollTo({ top: innerHeight * k }), screens);

/** Puts an ear on everything that goes to the loudspeakers. */
const ear = () => {
  const plug = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (to, ...rest) {
    if (to === this.context.destination) {
      const a = this.context.createAnalyser(), d = new Float32Array(a.fftSize);
      plug.call(this, a);
      window.__loud = () => (a.getFloatTimeDomainData(d), Math.max(...d.map(Math.abs)));
    }
    return plug.call(this, to, ...rest);
  };
};
const at = (path) => new URL(path, url).href;

const checks = [
  ["scrolling during the opening, then back up while About is still falling", {}, async ({ page, until, is }) => {
    await sleep(700);
    await scroll(page, 0.3);
    await until("heads for About", (s) => s.want === 1, 1500);
    await until("reaches the floor", (s) => s.stop === "about");
    is("the page settles on the section", Math.abs(await page.evaluate(() => scrollY / innerHeight - 1)) < 0.02, await page.evaluate(() => scrollY));
    await scroll(page, 0.6);
    await until("turns round", (s) => s.want === 0, 1500);
    await until("comes to rest on the finished name", (s) => Math.abs(s.R - s.NAME) < 0.001 && s.stop === "start" && s.copy === "start");
  }],
  ["turning a phone half way through", { viewport: phone, isMobile: true, hasTouch: true }, async ({ page, until, is }) => {
    await sleep(1500);
    await page.setViewportSize({ width: 780, height: 390 });
    const a = await until("carries on in the wide layout", (s) => s.R > 1.5 && s.R < s.NAME, 2000);
    await sleep(600);
    await page.setViewportSize(phone);
    await until("carries on in the tall layout", (s) => s.R > a.R, 2000);
    // Building the other layout takes about a third of a second on a laptop.
    const box = () => page.evaluate(() => { const c = document.querySelector("canvas"); return Math.abs(c.width / c.height - innerWidth / innerHeight); });
    const end = Date.now() + 1000;
    while ((await box()) > 0.02 && Date.now() < end) await sleep(30);
    is("the picture takes the shape of the window", (await box()) < 0.02, await box());
  }],
  // Headless Chrome never hides a tab, so hold the page's thread instead: like a waking tab, it then gets one frame after a long gap.
  ["coming back to a tab that was asleep", {}, async ({ page, state, is }) => {
    await sleep(1200);
    const quality = () => page.evaluate(() => JSON.stringify(window.__push.quality));
    const sharp = await quality();
    const [before, after] = await page.evaluate(async () => {
      const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const was = window.__push.state().R, end = performance.now() + 2500;
      while (performance.now() < end);
      document.dispatchEvent(new Event("visibilitychange"));
      await frame();
      return [was, window.__push.state().R];
    });
    is("continues from where it was", after >= before && after - before < 0.3, after - before);
    await sleep(600);
    is("and keeps moving", (await state()).R > after + 0.3, (await state()).R - after);
    is("the picture stays as sharp", (await quality()) === sharp, await quality());
  }],
  ["changing the lights twice while things fall", {}, async ({ page, until, state, is }) => {
    await sleep(1500);
    const was = (await state()).dark;
    await page.click(".switch");
    await until("the light starts to change", (s) => s.dark !== was && s.wave > 0.2, 2500);
    await page.click(".switch");
    const s = await until("the last choice wins", (x) => x.dark === was && x.wave === 1, 3500);
    is("the reaction kept going", s.R > 2, s.R);
    await page.click(".switch");
    await until("and it still works after that", (x) => x.dark !== was && x.wave === 1, 3500);
    const words = await page.evaluate(() => { const d = document.documentElement.dataset; return [d.theme, d.low, d.high]; });
    is("the words end up in the right colour", words.every((w) => w === words[0]), words);
  }],
  ["opening the page at About", {}, async ({ state, is }) => {
    await sleep(300);
    const s = await state();
    is("About is already standing", s.want === 1 && Math.abs(s.R - s.END) < 0.001 && s.copy === "about", s);
  }, `${url}?check#about`],
  ["picking Work in the menu, from the start", {}, async ({ page, until, is }) => {
    await sleep(700);
    const from = Date.now();
    await page.locator('.row a[href="#work"]').click();
    const s = await until("Work arrives", (x) => x.stop === "work", 9000), took = Date.now() - from;
    is("without running through everything first", took < 7000, took);
    await until("and finishes", (x) => x.R === x.work?.END && x.copy === "work", 9000);
    is("the stops up to Work are built", s.built >= 4, s.built);
    await page.locator('.row a[href="#start"]').click();
    await until("and back again", (x) => x.R === x.NAME && x.copy === "start", 12000);
  }],
  ["scrolling to the bottom faster than it can be built", {}, async ({ page, until }) => {
    await sleep(300);
    await scroll(page, 9);
    await until("gets to the last stop", (s) => s.want === s.stops - 1 && s.stop === "contact", 24000);
    await until("and finishes", (s) => s.R === s.contact?.END && s.copy === "contact", 16000);
  }],
  ["Work, with a mouse and with a keyboard", {}, async ({ page, state, is }) => {
    await sleep(400);
    const s = await state();
    is("it opens finished", s.R === s.work?.END && s.copy === "work", s.R);
    const over = () => page.evaluate(() => document.querySelector("#work [data-over] strong")?.textContent);
    await page.mouse.move(400, 470);
    await sleep(200);
    const pointed = await over();
    is("the slab under the pointer is picked", !!pointed, pointed);
    await page.mouse.move(1000, 90);
    await sleep(200);
    is("and let go", !(await over()), await over());
    for (let i = 0; i < 25 && (await over()) !== "Gitlytics"; i++) await page.keyboard.press("Tab");
    is("the keyboard reaches a slab", (await over()) === "Gitlytics", await over());
    await page.keyboard.press("Enter");
    await page.waitForURL("**/work/gitlytics", { timeout: 15000 });
  }, `${url}?check#work`],
  ["Work, with a finger, then turned", { viewport: phone, isMobile: true, hasTouch: true }, async ({ page, until, is }) => {
    await sleep(400);
    const over = () => page.evaluate(() => document.querySelector("#work [data-over] strong")?.textContent);
    await page.setViewportSize({ width: 780, height: 390 });
    await sleep(900);
    await until("stays finished when turned", (s) => s.R === s.work?.END && s.want === 3 && s.copy === "work", 3000);
    await page.setViewportSize(phone);
    await sleep(900);
    await until("and when turned back", (s) => s.R === s.work?.END && s.want === 3 && s.copy === "work", 3000);
    await page.touchscreen.tap(195, 350);
    await sleep(300);
    is("a tap shows what it is", !!(await over()) && page.url().includes("/push"), [await over(), page.url()]);
    await page.touchscreen.tap(195, 350);
    await page.waitForURL("**/work/*", { timeout: 15000 });
  }, `${url}?check#work`],
  ["Where it led, with a mouse", {}, async ({ page, state, is }) => {
    await sleep(400);
    const s = await state(), over = () => page.evaluate(() => document.querySelector("#path [data-over] strong")?.textContent);
    is("it opens finished", s.R === s.path?.END && s.copy === "path", s.R);
    await page.mouse.move(420, 90);
    await sleep(200);
    is("pointing at the slab that stands picks ZS", (await over()) === "ZS", await over());
    const links = await page.locator("#path a").evaluateAll((all) => all.map((a) => a.getAttribute("href")));
    is("the roles and the hackathon open", links.join() === "/experience/2,/experience/3,/experience/1,/work/inventory-system", links);
  }, `${url}?check#path`],
  ["Every push, with a mouse and with a keyboard", {}, async ({ page, state, is }) => {
    await sleep(400);
    const s = await state(), over = () => page.evaluate(() => document.querySelector("#pushes [data-over] p")?.firstChild.textContent.trim()), note = () => page.evaluate(() => document.querySelector("[data-note]").textContent);
    is("it opens finished", s.R === s.pushes?.END && s.copy === "pushes", s.R);
    is("every commit is counted", (await page.locator("[data-count]").textContent()) === "285", await page.locator("[data-count]").textContent());
    const sum = await page.locator("#pushes li span").evaluateAll((all) => all.reduce((n, x) => n + +x.textContent, 0));
    is("and the list adds up to that", sum === 285, sum);
    const rest = await note();
    await page.mouse.move(178, 450);
    await sleep(250);
    is("a domino says what it was", /, \d+ \w+ 202\d$/.test(await note()) && !!(await over()), [await note(), await over()]);
    await page.mouse.move(700, 20);
    await sleep(250);
    is("and stops saying it", (await note()) === rest && !(await over()), [await note(), await over()]);
    for (let i = 0; i < 30 && (await over()) !== "MusicSpace"; i++) await page.keyboard.press("Tab");
    is("the keyboard reaches a project", (await over()) === "MusicSpace", await over());
  }, `${url}?check#pushes`],
  ["Every push, with a finger, then back to the start", { viewport: phone, isMobile: true, hasTouch: true }, async ({ page, until, is }) => {
    await sleep(400);
    const note = () => page.evaluate(() => document.querySelector("[data-note]").textContent);
    await page.touchscreen.tap(110, 300);
    await sleep(300);
    is("a tap on a domino says what it was", /202\d$/.test(await note()), await note());
    await scroll(page, 0);
    await until("goes back to the finished name", (s) => s.R === s.NAME && s.copy === "start", 12000);
  }, `${url}?check#pushes`],
  ["Mumbai to Pune, with a mouse", {}, async ({ page, state, is }) => {
    await sleep(400);
    const s = await state(), words = () => page.locator("#places .copy").innerText();
    is("it opens finished", s.R === s.places?.END && s.copy === "places", s.R);
    const now = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" }).format(new Date());
    is("the time is the time there", (await words()).includes(now), [await words(), now]);
    await page.mouse.move(800, 360);
    await sleep(250);
    is("a toy says what it is", (await words()).includes("A red double-decker."), await words());
    await page.mouse.click(800, 360);
    await sleep(2600);
    const still = (await state()).drawn;
    await sleep(500);
    is("it hops, and then everything rests", (await state()).drawn === still, (await state()).drawn - still);
  }, `${url}?check#places`],
  ["From above, with a mouse", {}, async ({ page, state, is }) => {
    await sleep(300);
    const s = await state();
    is("it opens finished", s.R === s.above?.END && s.copy === "above", s.R);
    is("its words are there", (await page.locator("#above .copy").innerText()).includes("still the first push"), 0);
  }, `${url}?check#above`],
  ["Contact me: the balls, the message card and the run backwards", { expect: /status of 500/ }, async ({ page, state, until, is }) => {
    await sleep(400);
    const s = await state();
    is("it opens finished", s.R === s.contact?.END && s.copy === "contact", s.R);
    is("the address can be clicked", (await page.locator("#contact .mail").getAttribute("href")).startsWith("mailto:"), 0);
    await page.mouse.click(640, 280);
    await sleep(4200);
    const still = (await state()).drawn;
    await sleep(500);
    is("the balls hop and then rest", (await state()).drawn === still, (await state()).drawn - still);
    const card = page.locator("dialog.card"), open = () => card.evaluate((x) => x.open);
    let answer = 500, sent;
    await page.route("**/api/send-email", (r) => ((sent = r.request().postDataJSON()), r.fulfill({ status: answer, json: { success: answer === 200 } })));
    await page.getByRole("button", { name: "Write a message" }).click();
    await page.getByRole("button", { name: "Send message" }).click();
    is("an empty message is not sent", (await open()) && !sent, sent);
    await page.getByLabel("Your name").fill("A visitor");
    await page.getByLabel("Your email").fill("visitor@example.com");
    await page.getByRole("textbox", { name: "Message" }).fill("Hello.");
    await page.getByRole("button", { name: "Send message" }).click();
    await page.getByRole("alert").filter({ hasText: "did not send" }).waitFor({ timeout: 4000 });
    is("a failure keeps what was written", (await open()) && (await page.getByRole("textbox", { name: "Message" }).inputValue()) === "Hello.", 0);
    answer = 200;
    await page.getByRole("button", { name: "Send message" }).click();
    await page.getByRole("status").filter({ hasText: "on its way" }).waitFor({ timeout: 4000 });
    is("a sent message closes the card", !(await open()) && sent.email === "visitor@example.com" && !!sent.subject, sent);
    await page.getByRole("button", { name: "Set it up again" }).click();
    await sleep(1500);
    const half = await state();
    is("everything runs backwards, without a cut", half.R < s.R - 5 && half.R > 14, half.R);
    await until("back to the first stop", (x) => x.stop === "start" && x.want === 0 && x.copy === "start", 12000);
  }, `${url}?check#contact`],
  ["less motion", { reducedMotion: "reduce" }, async ({ page, state, is }) => {
    await sleep(400);
    const a = await state();
    is("the name is finished at once", Math.abs(a.R - a.NAME) < 0.001, a.R);
    await scroll(page, 1);
    await sleep(500);
    const b = await state();
    is("About is finished at once", Math.abs(b.R - b.END) < 0.001 && b.copy === "about", b.R);
    await page.mouse.move(300, 300);
    await sleep(500);
    is("then nothing is drawn", (await state()).drawn - b.drawn < 4, (await state()).drawn - b.drawn);
  }],
  ["at rest it stops drawing", {}, async ({ until, state, is }) => {
    // The next two stops are built once the picture is still.
    await until("finishes", (s) => s.R === s.NAME && s.built > 2, 16000);
    await sleep(700);
    const a = (await state()).drawn;
    await sleep(800);
    is("no work while nothing moves", (await state()).drawn === a, (await state()).drawn - a);
  }],
  ["without scripts", { javaScriptEnabled: false }, async ({ page, is }) => {
    const shown = await page.locator(".copy").evaluateAll((all) => all.map((e) => getComputedStyle(e).visibility + getComputedStyle(e).opacity)).catch(() => []);
    is("all the words can be read", shown.every((s) => s === "visible1") && shown.length === 9, shown);
    const links = await page.locator("#work a").evaluateAll((all) => all.filter((a) => a.getBoundingClientRect().height > 20).length);
    is("and every project opened", links === 8, links);
  }],
  ["dark from the start, on a phone", { viewport: phone, isMobile: true, hasTouch: true, colorScheme: "dark" }, async ({ page, state, is }) => {
    is("starts dark", (await state()).dark, await state());
    is("nothing sticks out sideways", await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), await page.evaluate(() => document.documentElement.scrollWidth));
  }],
  // ---------- the extras ----------
  ["sound: off until it is asked for, and off again", { script: ear }, async ({ page, is }) => {
    const button = page.getByRole("switch", { name: "Sound" }), loudest = (ms) => page.evaluate(async (ms) => {
      let top = 0;
      for (const end = performance.now() + ms; performance.now() < end; await new Promise((r) => setTimeout(r, 20))) top = Math.max(top, window.__loud?.() ?? 0);
      return top;
    }, ms);
    is("nothing is even loaded before", !(await page.evaluate(() => !!window.__loud)) && (await button.getAttribute("aria-checked")) === "false", 0);
    await button.click();
    await page.waitForFunction(() => window.__loud, null, { timeout: 5000 });
    await sleep(900);
    const on = await loudest(3000);
    is("the falling dominoes can be heard", on > 0.03 && on <= 1, on);
    await button.click();
    await sleep(900);
    is("and then it is silent", (await loudest(600)) < 0.002, await loudest(100));
  }],
  ["watch it run: it goes on by itself, and scrolling takes over", {}, async ({ page, until, state, is }) => {
    await page.getByRole("button", { name: "Watch it run" }).click();
    await until("goes on to About", (s) => s.want === 1, 16000);
    await until("and to the next", (s) => s.want === 2, 16000);
    is("the page comes along", Math.abs(await page.evaluate(() => scrollY / innerHeight - 2)) < 0.02, await page.evaluate(() => scrollY / innerHeight));
    is("Stop takes the place of the links", (await page.getByRole("button", { name: "Stop" }).isVisible()) && !(await page.locator('.top a[href="/facts"]').isVisible()), 0);
    await page.mouse.wheel(0, -40);
    await page.waitForFunction(() => !document.documentElement.hasAttribute("data-watching"), null, { timeout: 1000 }).catch(() => {});
    is("and the links are back", (await page.getByRole("button", { name: "Stop" }).count()) === 0 && (await page.locator('.top a[href="/facts"]').isVisible()), 0);
    await until("and comes to rest", (s) => s.R === s.NAME || s.R === s.about.END || s.R === s.tools.END, 14000);
    const r = (await state()).R;
    await sleep(4500);
    is("where it stays", (await state()).R === r, (await state()).R - r);
  }],
  ["watch it run: from the menu of a phone, further down", { viewport: phone, isMobile: true, hasTouch: true }, async ({ page, until, is }) => {
    await page.locator(".row-button").tap();
    await page.getByRole("dialog").getByRole("button", { name: "Watch it run" }).tap();
    await until("starts at the beginning", (s) => s.want === 0, 2000);
    await until("and goes on from there", (s) => s.want === 1 && s.R > s.NAME, 16000);
    await page.getByRole("button", { name: "Stop" }).press("Enter");
    await sleep(100);
    is("the keyboard is not left nowhere", await page.evaluate(() => !!document.activeElement.closest(".top a")), await page.evaluate(() => document.activeElement.tagName));
    await until("stops at a good place", (s) => s.R === s.about.END && s.copy === "about", 12000);
  }, `${url}?check#work`],
  ["facts: no 3D, one printed page, and on to the start", { flat: true }, async ({ page, is }) => {
    await sleep(900);
    is("the 3D is not started", !(await page.locator("canvas[data-on]").count()), 0);
    is("everything is on it", (await page.locator(".tablet li").count()) === 17 && (await page.locator(".tablet dt").count()) === 6, [await page.locator(".tablet li").count(), await page.locator(".tablet dt").count()]);
    const pages = (await page.pdf({ preferCSSPageSize: true })).toString("latin1").match(/\/Type\s*\/Page[^s]/g).length;
    is("it prints on one page", pages === 1, pages);
    await page.locator(".top-name").click();
    await page.waitForURL("**/push", { timeout: 9000 });
    await page.waitForSelector("canvas[data-on]:not([data-cut])", { timeout: 15000 });
    await page.waitForFunction(() => document.querySelector("#start").hasAttribute("data-open") || document.documentElement.hasAttribute("data-ready"), null, { timeout: 15000 });
    is("the page change is over", (await page.waitForFunction(() => !document.documentElement.dataset.turning, null, { timeout: 4000 }).catch(() => 0)) !== 0, 0);
  }, at("/facts")],
  ["page changes: to the facts and back, twice, with the lights changed in between", {}, async ({ page, until, state, is }) => {
    for (const dark of [true, false]) {
      await page.locator('.top a[href="/facts"]').click();
      await page.waitForURL("**/facts", { timeout: 9000 });
      await page.waitForFunction(() => !document.documentElement.dataset.turning, null, { timeout: 5000 });
      await page.getByRole("switch", { name: "Lights" }).click();
      const text = await page.evaluate(() => [getComputedStyle(document.querySelector(".top")).color, getComputedStyle(document.documentElement).backgroundColor]);
      is("the top can be read", text[0] !== text[1], text);
      await page.locator('.top a[href="/push#contact"]').click();
      await page.waitForURL("**/push#contact", { timeout: 9000 });
      await page.waitForFunction(() => !document.documentElement.dataset.turning, null, { timeout: 5000 });
      await until("Contact me is there", (s) => s.want === 8 && s.R === s.contact?.END && s.copy === "contact" && s.dark === dark, 20000);
    }
    is("it is drawing the right page", (await state()).stop === "contact", (await state()).stop);
  }, `${url}?check#about`],
  ["page changes: with less motion there is only a short fade", { reducedMotion: "reduce" }, async ({ page, is }) => {
    is("nothing to watch or to hear", !(await page.getByRole("button", { name: "Watch it run" }).isVisible()) && !(await page.getByRole("switch", { name: "Sound" }).isVisible()), 0);
    await page.locator('.top a[href="/facts"]').click();
    await page.waitForURL("**/facts", { timeout: 5000 });
    is("no slab", !(await page.evaluate(() => document.documentElement.dataset.turning)), 0);
  }],
  ["missing page: the domino goes back in, and the chain runs home", { flat: true, expect: /404/ }, async ({ page, is }) => {
    is("it says so", (await page.locator("h1").textContent()) === "This page is missing.", 0);
    is("nothing sticks out sideways", await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 0);
    await page.locator(".gap").focus();
    await page.keyboard.press("Enter");
    await sleep(1500);
    is("they all fall", (await page.locator(".at").first().evaluate((x) => +x.style.getPropertyValue("--a"))) > 0.8, 0);
    await page.waitForURL("**/push", { timeout: 6000 });
  }, at("/no/such/page")],
  ["missing page: without scripts, and with less motion", { flat: true, expect: /404/, javaScriptEnabled: false }, async ({ page, is }) => {
    is("both ways home are links", (await page.locator('a[href="/push"]').count()) === 2, await page.locator("a").count());
  }, at("/work/nothing-here")],
  // ---------- the project pages ----------
  ["a project: it plays, rests, and plays again", {}, async ({ page, is }) => {
    const at = () => page.evaluate(() => ({ ...window.__world.state(), rest: document.querySelector("[data-scene=story]").hasAttribute("data-rest") }));
    const wait = (what, ok, ms) => page.waitForFunction(ok, null, { timeout: ms }).catch(async () => is(what, false, await at()));
    await wait("the story starts by itself", () => window.__world.state().t[0] > 0.5, 6000);
    await wait("and comes to rest", () => window.__world.state().t[0] === window.__world.state().ends[0], 22000);
    await page.evaluate(() => scrollTo(0, innerHeight * 0.2));
    await sleep(300);
    is("scrolling leaves it alone", (await at()).t[0] === (await at()).ends[0], (await at()).t);
    await page.evaluate(() => scrollTo(0, 0));
    await page.getByRole("button", { name: "Play again" }).click();
    await wait("Play again winds it back", () => window.__world.state().t[0] < 1, 6000);
    await wait("and it goes forwards", () => window.__world.state().t[0] > 1.5, 6000);
    await page.evaluate(() => document.querySelector("[data-scene=closer]").scrollIntoView());
    await wait("the closer look plays when it is on the screen", () => window.__world.state().part === 1 && window.__world.state().t[1] > 0.5, 9000);
    const held = (await at()).t[0];
    await sleep(500);
    is("while the story waits", (await at()).t[0] === held, held);
  }, work("inventory-system")],
  ["a project: its pictures, and the keyboard", {}, async ({ page, is }) => {
    await page.locator(".shots button").first().focus();
    await page.keyboard.press("Enter");
    is("a picture opens", await page.locator("dialog.full").evaluate((d) => d.open), false);
    await sleep(400);
    is("at a good size", (await page.locator("dialog.full img").boundingBox()).width > 800, await page.locator("dialog.full img").boundingBox());
    await page.keyboard.press("Escape");
    is("and closes", !(await page.locator("dialog.full").evaluate((d) => d.open)), true);
    await page.getByRole("link", { name: "All projects" }).focus();
    await page.keyboard.press("Enter");
    await page.waitForURL("**/push#work", { timeout: 9000 });
  }, work("musicspace")],
  ["a project: on to the next, and back", {}, async ({ page, is }) => {
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await page.waitForFunction(() => window.__world.state().part === 2, null, { timeout: 9000 });
    await page.locator(".next a").click();
    await page.waitForURL("**/work/unisphere", { timeout: 9000 });
    await page.waitForFunction(() => window.__world?.state().t[0] > 0.3 && window.__world.state().part === 0, null, { timeout: 12000 });
    is("the next page starts at its top", (await page.evaluate(() => scrollY)) < 5, await page.evaluate(() => scrollY));
    is("in its own words", (await page.locator("h1").textContent()) === "Unisphere", await page.locator("h1").textContent());
    await page.goBack();
    await page.waitForURL("**/work/unhinged?check", { timeout: 9000 });
    await page.waitForFunction(() => document.querySelector("h1")?.textContent === "Unhinged" && window.__world?.state().ends.some(Boolean), null, { timeout: 12000 });
  }, work("unhinged")],
  ["a project: a click with Ctrl opens a new tab", {}, async ({ page, is }) => {
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    const [tab] = await Promise.all([page.context().waitForEvent("page", { timeout: 9000 }), page.locator(".next a").click({ modifiers: ["Control"] })]);
    await tab.waitForURL("**/work/gitlytics", { timeout: 9000 });
    is("and leaves this one", page.url().includes("inventory-system"), page.url());
  }, work("inventory-system")],
  ["a project: less motion", { reducedMotion: "reduce" }, async ({ page, is }) => {
    await sleep(500);
    const a = await page.evaluate(() => window.__world.state());
    is("the story is finished at once", a.t[0] === a.ends[0], a);
    await page.mouse.move(500, 300);
    await page.mouse.move(700, 340, { steps: 5 });
    await page.waitForFunction(() => window.__world.state().ends.every(Boolean), null, { timeout: 12000 });
    await sleep(500);
    const b = await page.evaluate(() => window.__world.state().drawn);
    await sleep(600);
    is("then nothing is drawn", (await page.evaluate(() => window.__world.state().drawn)) - b < 3, (await page.evaluate(() => window.__world.state().drawn)) - b);
  }, work("gitlytics")],
  ["a project: without scripts", { javaScriptEnabled: false }, async ({ page, is }) => {
    is("the words are there", (await page.locator("h1, h2, h3").count()) >= 7, await page.locator("h1, h2, h3").count());
    for (const s of ["story", "closer"]) {
      const file = await page.locator(`[data-scene=${s}]`).evaluate((e) => getComputedStyle(e).backgroundImage.match(/push\/work\/[^")]+/)?.[0]);
      is(`the ${s} has its picture`, !!file && (await page.request.get(new URL("/" + file, url).href)).ok(), file);
    }
  }, work("shopcart")],
  ["a project: a phone, turned while it plays", { viewport: phone, isMobile: true, hasTouch: true }, async ({ page, is }) => {
    await page.waitForFunction(() => window.__world.state().t[0] > 2, null, { timeout: 9000 });
    await page.setViewportSize({ width: 780, height: 390 });
    await page.waitForFunction(() => window.__world.state().t[0] === window.__world.state().ends[0], null, { timeout: 22000 }).catch(async () => is("it plays on to the end", false, await page.evaluate(() => window.__world.state())));
    is("nothing sticks out sideways", await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), await page.evaluate(() => document.documentElement.scrollWidth));
  }, work("mindlink")],
  ...["educare", "inventory-system", "gitlytics", "mindlink", "musicspace", "shopcart", "unhinged", "unisphere"].map((name, i) => [`the page of ${name}`, i % 2 ? { viewport: phone, isMobile: true, hasTouch: true, colorScheme: i % 4 > 1 ? "dark" : "light" } : { colorScheme: i % 4 > 1 ? "dark" : "light" }, async ({ page, is }) => {
    const ends = await page.evaluate(() => window.__world.ends());
    is("all three scenes are built", ends.length === 3 && ends.every((e) => e > 2 && e < 17), ends);
    is("nothing sticks out sideways", await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), await page.evaluate(() => document.documentElement.scrollWidth));
    await page.evaluate(async () => {
      for (const i of document.querySelectorAll(".shots img")) i.loading = "eager";
      await Promise.all([...document.querySelectorAll(".shots img")].map((i) => i.decode().catch(() => {})));
    });
    const broken = await page.evaluate(() => [...document.querySelectorAll(".shots img")].filter((i) => !i.naturalWidth).map((i) => i.alt));
    is("every picture loads", !broken.length, broken);
  }, work(name)]),
];
// Two at a time: enough to be quick, few enough that the graphics chip keeps up.
const only = process.argv.slice(2), queue = checks.filter(([name]) => !only.length || only.some((w) => name.toLowerCase().includes(w.toLowerCase())));
await Promise.all([0, 1].map(async () => {
  while (queue.length) await check(...queue.shift());
}));
await browser.close();

// A browser that cannot do 3D at all.
const plain = await chromium.launch({ channel: "chrome", args: ["--disable-3d-apis"] }), p = await plain.newPage({ viewport: wide });
await p.goto(url);
await p.waitForSelector("html[data-still]", { state: "attached", timeout: 15000 }).catch(() => {});
const fallback = await p.evaluate(() => [...document.querySelectorAll(".stop")].map((x) => getComputedStyle(x).backgroundImage + getComputedStyle(x.querySelector(".copy")).visibility));
const good = fallback.every((f) => /push\/.*webp.*visible$/.test(f));
if (!good) failed++;
console.log(good ? "ok    without WebGL" : `FAIL  without WebGL ${JSON.stringify(fallback)}`);
await plain.close();

console.log(failed ? `\n${failed} problem(s)` : "\nAll good.");
process.exit(failed ? 1 : 0);
