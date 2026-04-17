export function createGoldDustCanvas(canvas, options = {}) {
  const ctx = canvas.getContext("2d");
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const particles = [];
  const count = options.count ?? 80;
  const colors = options.colors ?? ["#C9A84C", "#E8C84A", "#FFD700", "#B87333"];

  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (w === 0 || h === 0) return;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.scale(dpr, dpr);
  }

  function spawn() {
    particles.length = 0;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (w === 0 || h === 0) return;
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.4 + Math.random() * 1.6,
        vx: (Math.random() - 0.5) * 0.35,
        vy: -0.15 - Math.random() * 0.55,
        a: 0.15 + Math.random() * 0.55,
        c: colors[(Math.random() * colors.length) | 0],
        tw: Math.random() * Math.PI * 2,
      });
    }
  }

  let raf = 0;
  function frame() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (w && h) {
      ctx.clearRect(0, 0, w, h);
      for (const p of particles) {
        p.tw += 0.02;
        p.x += p.vx + Math.sin(p.tw) * 0.15;
        p.y += p.vy;
        if (p.y < -4) {
          p.y = h + 4;
          p.x = Math.random() * w;
        }
        if (p.x < -4) p.x = w + 4;
        if (p.x > w + 4) p.x = -4;
        ctx.beginPath();
        ctx.fillStyle = p.c;
        ctx.globalAlpha = p.a;
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    raf = requestAnimationFrame(frame);
  }

  function start() {
    resize();
    spawn();
    cancelAnimationFrame(raf);
    frame();
  }

  const ro = new ResizeObserver(() => {
    resize();
    spawn();
  });
  ro.observe(canvas);

  return {
    start,
    stop: () => cancelAnimationFrame(raf),
  };
}
