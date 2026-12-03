// Small enhancements for the homepage. The page works without this file.
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 1. Cursor spotlight (desktop, fine pointer only).
  const spot = document.querySelector(".spot");
  if (spot && !reduce && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    let raf = 0;
    addEventListener("pointermove", (e) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        spot.style.setProperty("--x", e.clientX + "px");
        spot.style.setProperty("--y", e.clientY + "px");
      });
    }, { passive: true });
  }

  // 2. Mark the section in view in the side nav.
  const links = [...document.querySelectorAll(".toc a")];
  const sections = links
    .map((a) => document.querySelector(a.getAttribute("href")))
    .filter(Boolean);
  if (links.length && "IntersectionObserver" in window) {
    const setActive = (id) => {
      for (const a of links) {
        if (a.getAttribute("href") === "#" + id) a.setAttribute("aria-current", "location");
        else a.removeAttribute("aria-current");
      }
    };
    const io = new IntersectionObserver((entries) => {
      const visible = entries.filter((e) => e.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible[0]) setActive(visible[0].target.id);
    }, { rootMargin: "-20% 0px -65% 0px" });
    sections.forEach((s) => io.observe(s));
    // At the very bottom, the last section is the one being read.
    addEventListener("scroll", () => {
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) {
        setActive(sections[sections.length - 1].id);
      }
    }, { passive: true });
  }

  // 3. Branches: faint lines that grow in from the page edges once, then stop.
  const canvas = document.querySelector("canvas.art");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let w = 0, h = 0, dpr = 1;
  const size = () => {
    dpr = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth;
    h = innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(140, 150, 170, 0.13)";
  };

  const STEP = 6;
  const TURN = Math.PI / 12;
  let live = [];
  let timer = 0;

  const seed = () => {
    ctx.clearRect(0, 0, w, h);
    const r = Math.random;
    // One root on each of the four edges, aimed inward.
    // Each tree shares one step counter, so it bushes out briefly, then thins.
    const tree = () => ({ steps: 0 });
    live = [
      { x: w * (0.2 + r() * 0.6), y: -5, a: Math.PI / 2, t: tree() },
      { x: w + 5, y: h * (0.2 + r() * 0.6), a: Math.PI, t: tree() },
      { x: w * (0.2 + r() * 0.6), y: h + 5, a: -Math.PI / 2, t: tree() },
      { x: -5, y: h * (0.2 + r() * 0.6), a: 0, t: tree() },
    ];
    if (w < 500) live = [live[0], live[2]];
  };

  // Inspired by Anthony Fu's "plum" background on antfu.me (MIT); rewritten here.
  // Each tip draws a short segment and spawns up to two children that turn
  // slightly left or right. Early on most children survive; later only half do,
  // so each tree thins out and stops by itself.
  const grow = () => {
    const next = [];
    for (const b of live) {
      // Half the tips wait a frame, which staggers growth like a plant.
      if (!reduce && Math.random() < 0.5) { next.push(b); continue; }
      const len = Math.random() * STEP;
      const x2 = b.x + Math.cos(b.a) * len;
      const y2 = b.y + Math.sin(b.a) * len;
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      if (x2 < -100 || x2 > w + 100 || y2 < -100 || y2 > h + 100) continue;
      const p = ++b.t.steps <= 30 ? 0.8 : 0.5;
      if (Math.random() < p) next.push({ x: x2, y: y2, a: b.a + Math.random() * TURN, t: b.t });
      if (Math.random() < p) next.push({ x: x2, y: y2, a: b.a - Math.random() * TURN, t: b.t });
    }
    live = next.slice(0, 600);
  };

  const run = () => {
    if (reduce) {
      // Draw the finished pattern at once, with no animation.
      for (let i = 0; i < 600 && live.length; i++) grow();
      return;
    }
    let frames = 0;
    const tick = () => {
      grow();
      // Hard stop after about 15 seconds so the page goes quiet.
      if (live.length && ++frames < 600) timer = setTimeout(tick, 1000 / 40);
    };
    tick();
  };

  const start = () => {
    clearTimeout(timer);
    size();
    seed();
    run();
  };

  let resizeTimer = 0;
  addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (Math.abs(innerWidth - w) > 40 || Math.abs(innerHeight - h) > 120) start();
    }, 250);
  });

  start();
})();
