import { arrived as tell, getView, onLeave, onView, type View } from "../store";
import { projectAt } from "../worlds";
import { openHouse } from "./house";

/** A view that can have the canvas. */
export interface Show {
  /** Has it a way out of its own to that page? */
  leads(to: View): boolean;
  /** Plays its way out towards another page, and ends on that page's colour if it can. */
  leave(to: View): Promise<void>;
  /** Stops, and takes its things out of the scene. */
  pause(): void;
  /** Takes the canvas. `from` is the view that had it before. */
  resume(from?: View): void;
  dispose(): void;
}

/** The facts have no 3D: the canvas waits out of sight until another page needs it. */
const nothing: Show = {
  leads: () => false,
  leave: async () => {},
  pause() {},
  resume() {
    // The page itself knows what light it is in.
    delete document.documentElement.dataset.low;
    delete document.documentElement.dataset.high;
  },
  dispose() {},
};

// Each view is its own download, fetched when it is first needed.
const load = {
  run: () => import("./director"),
  visit: () => import("./visit"),
};

/** Runs the one canvas of the site, and hands it to whichever page is open. */
export async function host(canvas: HTMLCanvasElement) {
  const html = document.documentElement, house = await openHouse(canvas);
  let run: Show | undefined, shown: Show | undefined, now: View | undefined, busy = false, gone = false, late = 0;
  const make = async (view: View) => (view === "facts" ? nothing : view === "run" ? (run ??= await (await load.run()).direct(house)) : (await load.visit()).visit(house, view));

  async function change() {
    if (busy) return;
    busy = true;
    while (!gone && getView() && getView() !== now) {
      const next = getView()!, from = now;
      canvas.dataset.cut = "";
      shown?.pause();
      if (shown && shown !== run) shown.dispose(); // the run is kept, so going back to it is instant
      shown = undefined;
      now = next;
      const view = await make(next);
      if (gone || getView() !== next) {
        if (view !== run) view.dispose();
        continue;
      }
      shown = view;
      house.settle(); // the lights may have changed while the canvas was away
      view.resume(from);
      arrived();
      if (view !== nothing) {
        delete canvas.dataset.cut;
        canvas.dataset.on = "";
      }
      tell();
    }
    busy = false;
  }
  const arrived = () => {
    clearTimeout(late);
    delete html.dataset.leaving;
    html.style.removeProperty("--floor");
  };
  const offView = onView(change), offLeave = onLeave((to, fade) => (shown && !busy && (fade || shown.leads(to)) ? leave(shown, to) : undefined));
  async function leave(show: Show, to: View) {
    html.dataset.leaving = "";
    void (to === "run" ? load.run() : to !== "facts" && load.visit().then((m) => m.fetchWorld(to))); // meanwhile
    await show.leave(to);
    // The next page's colour is already behind the canvas when it fades, so nothing flashes in between.
    if (to !== "run" && to !== "facts") html.style.setProperty("--floor", projectAt(to)[house.isDark() ? "night" : "colour"]);
    canvas.dataset.cut = "";
    await new Promise((done) => setTimeout(done, 170));
    // Should the other page never come, this one carries on.
    late = window.setTimeout(() => {
      if (gone || busy || shown !== show || getView() !== now) return;
      arrived();
      show.pause();
      show.resume(now);
      delete canvas.dataset.cut;
    }, 8000);
  }
  await change();
  return () => {
    gone = true;
    arrived();
    offView();
    offLeave();
    shown?.pause();
    if (shown !== run) shown?.dispose();
    run?.dispose();
    house.dispose();
  };
}
