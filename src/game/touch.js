// The page never zooms (22 December 2026). A five-year-old taps twice, taps with two fingers and pinches, and Safari on the iPad then zoomed
// into the page and left her there: it does not listen to user-scalable=no, and a touch-action on the page stops counting inside anything
// that scrolls (every panel does). So the lock has three layers:
//  1. shell.html gives every element a touch-action without pinch or double tap (none, or pan-y where something scrolls);
//  2. here, two fingers moving and Safari's own gesture events are stopped (a plain tap with a second finger still counts as a tap);
//  3. should the page be zoomed all the same, it is set back to full size at once.
export function lockZoom() {
  const no = e => { if (e.cancelable) e.preventDefault(); };
  for (const type of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick']) document.addEventListener(type, no, { passive: false });
  document.addEventListener('touchmove', e => { if (e.touches.length > 1 || (e.scale && e.scale !== 1)) no(e); }, { passive: false });
  // A pinch on a trackpad comes as a wheel with ctrl held.
  document.addEventListener('wheel', e => { if (e.ctrlKey) no(e); }, { passive: false });
  // Back to full size: writing the viewport tag again makes the browser fit the page anew.
  const meta = document.querySelector('meta[name=viewport]'), vv = window.visualViewport; if (!meta || !vv) return;
  const want = meta.content; let timer = 0;
  const check = () => {
    clearTimeout(timer); if (vv.scale < 1.02) return;
    timer = setTimeout(() => { meta.content = want + ', minimum-scale=1'; requestAnimationFrame(() => { meta.content = want; scrollTo(0, 0); }); }, 120);
  };
  vv.addEventListener('resize', check); vv.addEventListener('scroll', check);
}
