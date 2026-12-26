import { onArrive, type View } from "../store";

/** Page changes need a browser that can hold on to the old page, and a visitor who does not mind things moving. */
export const canTurn = () => !!document.startViewTransition && document.visibilityState === "visible" && !matchMedia("(prefers-reduced-motion: reduce)").matches;

/** How long the old page may stand there while the next one gets ready. After that it falls anyway. */
const PATIENCE = 700;

/**
 * Changes the page like one domino knocking the next: the old page tips over its corner and falls out of the window,
 * and the new one behind it rocks into place.
 */
export function turnTo(to: View, change: () => void) {
  const html = document.documentElement;
  html.dataset.turning = to === "run" ? "back" : "on";
  const turn = document.startViewTransition(
    () =>
      new Promise<void>((done) => {
        const late = setTimeout(go, PATIENCE), off = onArrive(go);
        function go() {
          clearTimeout(late);
          off();
          done();
        }
        change();
      }),
  );
  const end = () => {
    delete html.dataset.turning;
  };
  turn.ready.catch(() => {}); // a second change can cut the first one short
  turn.finished.then(end, end);
}
