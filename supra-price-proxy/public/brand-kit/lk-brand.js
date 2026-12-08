/* ListeningKit / go getters brand kit: the moving dither and the hand-drawn arrows.
   - Any element with class "dither" gets the brand-blue Bayer dither canvas (same maths as ui-kit Dither.tsx).
   - Any <span class="arrow" data-arrow="down|curl|side|right"> gets a hand-drawn arrow.
     data-flip="x" or "y" or "xy" mirrors it, data-size scales it (default 1). */
(function () {
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);
  const PIXEL = 3, LEVELS = 4, COLOR = [42, 140, 255];

  function dither(host) {
    const c = document.createElement("canvas");
    c.className = "lk-dither";
    c.setAttribute("aria-hidden", "true");
    host.prepend(c);
    const ctx = c.getContext("2d");
    let w = 1, h = 1, img;
    const size = () => {
      w = Math.max(1, Math.ceil(c.clientWidth / PIXEL));
      h = Math.max(1, Math.ceil(c.clientHeight / PIXEL));
      c.width = w; c.height = h; img = ctx.createImageData(w, h);
    };
    const draw = (t) => {
      const d = img.data;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const u = x / 14, v = y / 14;
        const n = (Math.sin(u + t) + Math.sin(v * 1.3 - t * 0.8) + Math.sin((u + v) * 0.7 + t * 0.5) + Math.sin(Math.hypot(u - 9, v - 5) * 0.9 - t)) / 4;
        const q = Math.floor((n * 0.5 + 0.5) * (LEVELS - 1) + BAYER[(y & 3) * 4 + (x & 3)]) / (LEVELS - 1);
        const i = (y * w + x) * 4;
        d[i] = COLOR[0]; d[i + 1] = COLOR[1]; d[i + 2] = COLOR[2]; d[i + 3] = Math.round(q * 255);
      }
      ctx.putImageData(img, 0, 0);
    };
    size();
    new ResizeObserver(() => { size(); draw(last / 1600); }).observe(c);
    let last = 0;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return draw(2);
    const loop = (ms) => { if (ms - last > 45) { last = ms; draw(ms / 1600); } requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }

  const ARROWS = {
    // curls down into whatever is below and to the right
    down: '<svg viewBox="0 0 40 36" width="40" height="36"><path d="M3 5 C 24 2, 34 10, 30 28"/><path d="M22 21 L 30 29 L 36 20"/></svg>',
    // from a corner, curling into a target (flip to aim from any corner)
    curl: '<svg viewBox="0 0 110 90" width="80" height="64"><path d="M6 8 C 14 54, 52 78, 100 80"/><path d="M84 68 L 101 80 L 85 90"/></svg>',
    // a long sweep sideways, for a note beside something
    side: '<svg viewBox="0 0 120 80" width="120" height="80"><path d="M8 6 C 18 52, 60 70, 108 56"/><path d="M92 44 L 109 56 L 92 68"/></svg>',
    right: '<svg viewBox="0 0 90 30" width="90" height="30"><path d="M4 18 C 30 6, 56 26, 84 14"/><path d="M72 6 L 85 14 L 73 23"/></svg>',
  };

  function arrow(el) {
    el.innerHTML = ARROWS[el.dataset.arrow] || ARROWS.down;
    const s = el.querySelector("svg");
    s.setAttribute("fill", "none"); s.setAttribute("stroke", "currentColor"); s.setAttribute("stroke-width", "3.5");
    s.setAttribute("stroke-linecap", "round"); s.setAttribute("stroke-linejoin", "round"); s.setAttribute("aria-hidden", "true");
    const f = el.dataset.flip || "", k = parseFloat(el.dataset.size || "1");
    s.style.transform = `scale(${(f.includes("x") ? -1 : 1) * k}, ${(f.includes("y") ? -1 : 1) * k})`;
  }

  function init(root) {
    (root || document).querySelectorAll(".dither:not([data-lk])").forEach((el) => { el.dataset.lk = "1"; dither(el); });
    (root || document).querySelectorAll(".arrow[data-arrow]").forEach(arrow);
  }
  window.lkBrand = { init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => init());
  else init();
})();
