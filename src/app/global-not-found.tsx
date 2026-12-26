import type { Metadata } from "next";

export const metadata: Metadata = { title: "Page not found | Varsha Islur" };

// Two root layouts means there is no single layout to build a 404 from. This one brings its own styles and script,
// because anything it imports (fonts, style sheets) would be added to every other page as well.

/** Where the chain runs to. */
const HOME = "/push";
const MANY = 11, GAP = 6; // how many dominoes, and which one is missing
const PAINTS = ["#ea3413", "#fffaf0"], PIPS = [[1], [0, 2], [0, 1, 2], [0, 2, 3, 5], [0, 1, 2, 3, 5]];

const css = `
:root{--floor:#ffd75e;--text:#18226b;--home:#a6d6f4;--shade:rgb(96 58 0/.34)}
html{background:var(--floor);color:var(--text);font:500 19px/1.45 system-ui,sans-serif;-webkit-text-size-adjust:100%}
body{margin:0;min-height:100svh;overflow:hidden;position:relative}
.words{position:absolute;z-index:2;left:clamp(18px,2.6vw,40px);bottom:max(34px,env(safe-area-inset-bottom));max-width:32em;padding-right:18px}
h1{margin:0;font-size:clamp(36px,6vw,84px);line-height:1;letter-spacing:-.045em;font-weight:850;text-wrap:balance}
p{margin:.7em 0 .9em;text-wrap:pretty}
a{color:inherit}
.words a{font-weight:650;text-underline-offset:.25em}
:focus-visible{outline:3px solid currentColor;outline-offset:6px;border-radius:4px}
.table{position:absolute;inset:0;perspective:1500px;perspective-origin:50% 20%}
.line{--h:min(23vh,15vw,230px);--w:calc(var(--h)*.52);--t:calc(var(--h)*.15);--s:calc(var(--h)*.45);position:absolute;left:65%;top:43%;width:0;height:0;transform-style:preserve-3d;transform:rotateX(-24deg) rotateY(32deg)}
.at{position:absolute;transform-style:preserve-3d;transform:translate3d(calc((var(--i) - 4.7)*var(--s)),0,0)}
.tile{position:absolute;transform-style:preserve-3d;transform-origin:0 0;transform:rotateZ(calc(var(--a,0)*1rad))}
.tile i{position:absolute;display:block;backface-visibility:hidden;border-radius:calc(var(--h)*.035);background:var(--c)}
.tile .side{width:var(--t);height:var(--h);left:calc(var(--t)*-1);top:calc(var(--h)*-1);transform:translateZ(calc(var(--w)/2));background:color-mix(in srgb,var(--c),#18226b 20%)}
.tile .top{width:var(--t);height:var(--w);left:calc(var(--t)*-1);top:calc(var(--h)*-1 - var(--w)/2);transform:rotateX(90deg);background:color-mix(in srgb,var(--c),#fff 38%)}
.tile .face{width:var(--w);height:var(--h);left:calc(var(--t)*-1 - var(--w)/2);top:calc(var(--h)*-1);transform:rotateY(-90deg)}
.tile .face::after{content:"";position:absolute;left:12%;right:12%;top:50%;height:2px;margin-top:-1px;background:var(--ink);opacity:.55}
.tile .face b{position:absolute;width:19%;aspect-ratio:1;border-radius:50%;background:var(--ink);transform:translate(-50%,-50%)}
.shade{position:absolute;left:calc(var(--t)*-1.3);top:calc(var(--w)/-2);width:calc(var(--t)*1.6 + var(--h)*sin(var(--a,0)*1rad));height:var(--w);transform-origin:0 50%;transform:rotateX(90deg);background:var(--shade);filter:blur(7px);border-radius:8px}
.gap{position:absolute;transform-style:preserve-3d;width:0;height:0;color:inherit;outline:0}
.slot{position:absolute;left:calc(var(--t)*-1);top:calc(var(--w)/-2);width:var(--t);height:var(--w);transform:rotateX(90deg);border:3px dashed currentColor;box-sizing:border-box;border-radius:5px}
.gap:focus-visible .slot{outline:3px solid currentColor;outline-offset:5px}
.reach{position:absolute;left:calc(var(--h)*-.55);top:calc(var(--h)*-1.7);width:calc(var(--h)*.95);height:calc(var(--h)*2.150);transform:rotateY(-32deg);cursor:pointer}
.lift{position:absolute;transform-style:preserve-3d;transform:translateY(calc(var(--y,1)*var(--h)*-.55))}
.gap .shade{opacity:calc(1 - var(--y,1)*.62)}
@media(prefers-reduced-motion:no-preference){.gap:not([data-go]) .lift{animation:wait 2.6s ease-in-out infinite}.gap:not([data-go]):hover .lift{animation-duration:1.1s}}
@keyframes wait{50%{transform:translateY(calc(var(--h)*-.63))}}
.home{position:fixed;z-index:3;left:var(--x,50%);top:var(--yy,50%);width:10px;height:10px;margin:-5px;border-radius:50%;background:var(--home);transform:scale(0);pointer-events:none}
.home[data-go]{transform:scale(420);transition:transform .75s cubic-bezier(.5,0,.8,.6)}
@media(max-aspect-ratio:1){.line{--h:min(21vh,32vw);left:50%;top:41%;transform:rotateX(-30deg) rotateY(50deg)}}
@media(max-height:560px) and (min-aspect-ratio:1){h1{font-size:32px}p{margin:.4em 0 .5em;max-width:24em}.line{--h:23vh;top:47%;left:71%}}
`;
const dark = `:root{--floor:#2c1d05;--text:#fffaf0;--home:#0a1130;--shade:rgb(0 0 0/.6)}`;

// Runs without React: the same maths as the dominoes in the 3D, each one leaning on the next.
const script = `(function(){
var d=document,r=d.documentElement,t;try{t=localStorage.getItem("theme")}catch(e){}
if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";
r.dataset.theme=t;
var gap=d.querySelector(".gap"),home=d.querySelector(".home"),all=[].slice.call(d.querySelectorAll(".at")),n=all.length,s=.45,k=.15,beat=.075;
function touch(p){return p+Math.asin(Math.min(1,s*Math.cos(p)-k))}
var first=touch(0);
/* The last one has nothing to lean on. */
function flat(w){var a=first*w;if(w>1){var u=(w-1)*beat;a=first+first/beat*.55*u+26*u*u}if(a>=Math.PI/2){var b=(a-Math.PI/2)*3;a=Math.PI/2-.12*Math.sin(Math.min(Math.PI,b*2))}return a}
function lean(i,w){if(w<=0)return 0;if(i===n-1)return flat(w);if(w<=1)return first*(.55*w+.45*w*w);return touch(lean(i+1,w-1))}
function go(){
  if(gap.hasAttribute("data-go"))return;
  gap.setAttribute("data-go","");
  var from=performance.now(),DROP=.34,PUSH=DROP+.42,OVER=PUSH+beat*(n-1)+.62,left=false;
  (function frame(now){
    var t=(now-from)/1000,u=t-DROP,y=t<DROP?1-(t/DROP)*(t/DROP):.1*Math.abs(Math.sin(u*13))*Math.exp(-u*9);
    gap.style.setProperty("--y",Math.max(0,y));
    all.forEach(function(x,i){x.style.setProperty("--a",lean(i,(t-PUSH)/beat-i))});
    if(t>OVER&&!left){
      left=true;
      var q=all[n-1].querySelector(".top").getBoundingClientRect();
      home.style.setProperty("--x",q.left+q.width/2+"px");home.style.setProperty("--yy",q.top+q.height/2+"px");
      home.getBoundingClientRect();home.setAttribute("data-go","");
      setTimeout(function(){location.href=gap.href},700);
    }
    if(t<OVER+1.5)requestAnimationFrame(frame);
  })(from);
}
gap.addEventListener("click",function(e){
  if(e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  e.preventDefault();go();
});
/* Coming back with the browser's button: everything stands again. */
addEventListener("pageshow",function(e){if(e.persisted)location.reload()});
})()`;

function Tile({ i }: { i: number }) {
  const red = i % 2 === 0;
  return (
    <span className="tile" style={{ "--c": PAINTS[red ? 0 : 1], "--ink": red ? "#fffaf0" : "#18226b" } as React.CSSProperties}>
      <i className="side" />
      <i className="top" />
      <i className="face">
        {[0, 1].flatMap((half) => PIPS[(i * 2 + half * 3) % PIPS.length].map((p) => <b key={`${half}${p}`} style={{ left: `${p > 2 ? 72 : p === 1 ? 50 : p === 0 ? 28 : 72}%`, top: `${half * 50 + (p === 0 || p === 5 ? 12 : p === 1 ? 25 : 38)}%` }} />))}
      </i>
    </span>
  );
}

export default function GlobalNotFound() {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <style>{`${css}[data-theme=dark]${dark}@media(prefers-color-scheme:dark){html:not([data-theme])${dark.slice(5)}}`.replace("[data-theme=dark]:root", ":root[data-theme=dark]")}</style>
        <main>
          <div className="table">
            <div className="line">
              {Array.from({ length: MANY }, (_, i) => (
                <div key={i} className="at" style={{ "--i": i } as React.CSSProperties}>
                  {i === GAP ? (
                    <a className="gap" href={HOME} aria-label="Put the missing domino back, and go to the start">
                      <span className="shade" />
                      <span className="slot" />
                      <span className="lift">
                        <Tile i={i} />
                      </span>
                      <span className="reach" />
                    </a>
                  ) : (
                    <>
                      <span className="shade" />
                      <Tile i={i} />
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
          <div className="words">
            <h1>This page is missing.</h1>
            <p>There is nothing at this address. Put the domino back, and the push will take you to the start.</p>
            <a href={HOME}>Go to the start</a>
          </div>
        </main>
        <div className="home" />
        <script dangerouslySetInnerHTML={{ __html: script }} />
      </body>
    </html>
  );
}
