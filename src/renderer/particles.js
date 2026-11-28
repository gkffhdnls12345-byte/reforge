/**
 * 칼 주변의 불똥.
 * aura 이름마다 방향과 모양이 다르다. 심연은 아래로, 화룡은 빠르게 올라간다.
 */

const MODES = {
  ash: { dir: -1, speed: 18, size: 2.1, alpha: 0.32 },
  spark: { dir: -1, speed: 28, size: 1.5, alpha: 0.4 },
  knight: { dir: -1, speed: 22, size: 1.7, alpha: 0.42 },
  rune: { dir: -1, speed: 14, size: 2.3, alpha: 0.48, square: true },
  void: { dir: 1, speed: 22, size: 1.8, alpha: 0.5 },
  flame: { dir: -1, speed: 40, size: 2.5, alpha: 0.55 },
  dawn: { dir: -1, speed: 14, size: 2.4, alpha: 0.34 },
  legend: { dir: -1, speed: 18, size: 2.2, alpha: 0.48 },
  prism: { dir: -1, speed: 18, size: 1.9, alpha: 0.55, prism: true },
  gleam: { dir: -1, speed: 10, size: 1.6, alpha: 0.62 },
  storm: { dir: -1, speed: 34, size: 1.6, alpha: 0.5 },
};

function hexToRgb(hex) {
  const value = hex.replace("#", "");
  const n = Number.parseInt(value.length === 3 ? value.split("").map((c) => c + c).join("") : value, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

export function createParticles(canvas) {
  const ctx = canvas.getContext("2d");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let width = 1;
  let height = 1;
  let theme = { color: "#e0a06a", mode: "ash", stage: 0 };
  let rgb = hexToRgb(theme.color);
  const motes = [];
  let running = !reduce;
  let raf = 0;
  let last = performance.now();

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spawn(extra = {}) {
    const mode = MODES[theme.mode] || MODES.ash;
    const life = 1.6 + Math.random() * 2.4;
    motes.push({
      x: width * (0.38 + Math.random() * 0.24),
      y: height * (0.42 + Math.random() * 0.28),
      vx: (Math.random() - 0.5) * 16,
      vy: mode.dir * mode.speed * (0.5 + Math.random()),
      life,
      age: extra.age ?? 0,
      size: mode.size * (0.6 + Math.random()),
      square: Boolean(mode.square),
      prism: Boolean(mode.prism),
      hue: Math.random() * 360,
      burst: Boolean(extra.burst),
    });
  }

  function setTheme(view) {
    theme = { color: view.particle, mode: view.aura, stage: view.stage };
    rgb = hexToRgb(view.particle || "#e0a06a");
    const want = 14 + Math.min(view.stage, 12) * 2 + view.enhance;
    const ambient = motes.reduce((count, mote) => count + (mote.burst ? 0 : 1), 0);
    for (let i = ambient; i < want; i += 1) spawn();
    if (motes.length > 180) motes.splice(0, motes.length - 180);
  }

  function burst(kind) {
    const alarm = kind === "guarded";
    const count = kind === "great" ? 96 : kind === "destroy" || alarm || kind === "evolve" ? 36 : 18;
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.2;
      const speed = (alarm ? 70 : 40) + Math.random() * (alarm ? 140 : 90);
      motes.push({
        x: width * 0.5,
        y: height * 0.42,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: (alarm ? 0.7 : 0.45) + Math.random() * (alarm ? 0.55 : 0.45),
        age: 0,
        size: (alarm ? 2.8 : 1.6) + Math.random() * (alarm ? 3.4 : 2.2),
        square: kind === "fail",
        prism: kind === "evolve" || kind === "great",
        hue: Math.random() * 360,
        burst: true,
        paint: alarm ? "255, 248, 220" : "",
      });
    }
  }

  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    ctx.clearRect(0, 0, width, height);
    const mode = MODES[theme.mode] || MODES.ash;

    for (let i = motes.length - 1; i >= 0; i -= 1) {
      const mote = motes[i];
      mote.age += dt;
      if (mote.age >= mote.life) {
        if (mote.burst) motes.splice(i, 1);
        else {
          mote.age = 0;
          mote.x = width * (0.38 + Math.random() * 0.24);
          mote.y = mode.dir < 0 ? height * (0.55 + Math.random() * 0.2) : height * (0.28 + Math.random() * 0.16);
          mote.vy = mode.dir * mode.speed * (0.5 + Math.random());
          mote.vx = (Math.random() - 0.5) * 16;
        }
        continue;
      }
      mote.x += mote.vx * dt;
      mote.y += mote.vy * dt;
      mote.vx *= mote.burst ? 0.98 : 1;
      const t = 1 - mote.age / mote.life;
      const alpha = mode.alpha * t * (mote.burst ? 1.4 : 1);
      if (mote.paint) {
        ctx.fillStyle = `rgba(${mote.paint}, ${Math.min(1, alpha * 1.8)})`;
      } else if (mote.prism) {
        ctx.fillStyle = `hsla(${(mote.hue + now / 20) % 360}, 80%, 72%, ${alpha})`;
      } else {
        ctx.fillStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
      }
      if (mote.square) {
        ctx.fillRect(mote.x, mote.y, mote.size, mote.size);
      } else {
        ctx.beginPath();
        ctx.arc(mote.x, mote.y, mote.size * t + 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    raf = requestAnimationFrame(frame);
  }

  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  if (running) raf = requestAnimationFrame(frame);

  document.addEventListener("visibilitychange", () => {
    if (reduce) return;
    running = !document.hidden;
    if (running) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    } else {
      cancelAnimationFrame(raf);
    }
  });

  return { setTheme, burst };
}
