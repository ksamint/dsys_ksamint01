// The two drawings of the page. Both are one field of dots that wait in grey until someone looks.
// On the first screen, a finger, a mouse or the scroll does the looking. Beside the names, each IP has its own part of the
// field: the ground in the middle, what stands on it around that, the others outside. The one being read is in colour,
// the ones it is linked to are black. scripts/page.ts puts this file into index.html.
import { hue } from './ksamint.ts';

{
  type Dot = { x: number; y: number; r: number; a: number; colour: string; to: 0 | 1 | 2; at: number; was: 0 | 1 | 2 };
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, TAU = Math.PI * 2, GOLD = Math.PI * (3 - Math.sqrt(5));
  const get = <E extends HTMLElement>(id: string) => document.getElementById(id) as E | null;

  /** A round field of n dots on a canvas. Dots go from one state to the next: 0 grey, 1 in colour, 2 black. */
  function field(canvas: HTMLCanvasElement, n: number, place: (w: number, h: number) => { r: number; x: number; y: number }, drawn?: () => void) {
    const ctx = canvas.getContext("2d"), turn = Math.random() * 360;
    const dots: Dot[] = Array.from({ length: n }, (_, i) => {
      const r = Math.sqrt((i + 0.5) / n), a = i * GOLD;
      return { x: Math.cos(a) * r, y: Math.sin(a) * r, r, a: ((a + Math.PI / 2) % TAU + TAU) % TAU, colour: hue(turn + a * 180 / Math.PI + r * 190), to: 0, at: 1, was: 0 };
    });
    let R = 1, cx = 0, cy = 0, wide = 0, high = 0, busy = false;
    const paint = (d: Dot, state: 0 | 1 | 2, alpha: number, size: number) => {
      if (!ctx || alpha <= 0) return;
      ctx.globalAlpha = alpha; ctx.fillStyle = state === 1 ? d.colour : state === 2 ? "#111111" : "#D6D6D6";
      ctx.beginPath(); ctx.arc(cx + d.x * R, cy + d.y * R, size, 0, TAU); ctx.fill();
    };
    const draw = () => {
      busy = false; if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const gap = R / Math.sqrt(n), size = (s: 0 | 1 | 2) => gap * (s === 0 ? 0.34 : s === 1 ? 0.64 : 0.5);
      let moving = false;
      for (const d of dots) {
        if (d.at < 1) { d.at = calm ? 1 : Math.min(1, d.at + 0.07); moving = true; }
        const k = size(d.was) + (size(d.to) - size(d.was)) * d.at;
        if (d.at < 1) paint(d, d.was, 1, k);
        paint(d, d.to, d.at, k);
      }
      drawn?.(); if (moving) again();
    };
    const again = () => { if (!busy) { busy = true; requestAnimationFrame(draw); } };
    const fit = () => {
      const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h || (w === wide && h === high)) return;
      const q = Math.min(2, devicePixelRatio || 1), p = place(w, h);
      wide = w; high = h; canvas.width = w * q; canvas.height = h * q; R = p.r * q; cx = p.x * q; cy = p.y * q; again();
    };
    new ResizeObserver(fit).observe(canvas); fit();
    const set = (d: Dot, to: 0 | 1 | 2) => { if (d.to === to) return; d.was = d.to; d.to = to; d.at = 0; again(); };
    return { dots, set, at: (e: PointerEvent) => { const b = canvas.getBoundingClientRect(), q = canvas.width / b.width; return [((e.clientX - b.left) * q - cx) / R, ((e.clientY - b.top) * q - cy) / R]; } };
  }

  document.documentElement.classList.add("js");

  // ───────── the first screen ─────────
  const sky = get<HTMLCanvasElement>("look"), count = get("count");
  if (sky) {
    let seen = 0;
    const total = innerWidth < 600 ? 560 : 900;
    const f = field(sky, total, (w, h) => ({ r: Math.min(w * 0.455, h * 0.385), x: w / 2, y: h * 0.485 }), () => { if (count) count.textContent = `${seen} / ${total}`; });
    const look = (x: number, y: number, reach: number) => { for (const d of f.dots) if (!d.to && Math.hypot(d.x - x, d.y - y) < reach) { seen++; f.set(d, 1); } };
    const reach = total < 900 ? 0.16 : 0.12;
    sky.addEventListener("pointermove", e => { const [x, y] = f.at(e); look(x, y, reach); });
    // a tap opens a ring that grows from the finger
    sky.addEventListener("pointerdown", e => { const [x, y] = f.at(e); if (calm) return look(x, y, 0.36); for (let k = 0; k < 9; k++) setTimeout(() => look(x, y, reach + k * 0.026), k * 34); });
    // scrolling on is looking too: the light rises from below, and all is clear by the time the screen is gone
    const rise = () => { const p = Math.min(1, scrollY / (sky.clientHeight * 0.72)); if (p > 0.02) for (const d of f.dots) if (!d.to && d.y > 1 - p * 2.06) { seen++; f.set(d, 1); } };
    addEventListener("scroll", rise, { passive: true }); rise();
    // one glance by itself, so that the page explains what to do
    for (let k = 0; k < 46; k++) { const a = -2.4 + k * 0.075, r = 0.74 - k * 0.009, go = () => look(Math.cos(a) * r, Math.sin(a) * r, 0.1); if (calm) go(); else setTimeout(go, 700 + k * 46); }
  }

  // ───────── the IPs ─────────
  const map = get<HTMLCanvasElement>("map"), rows = Array.from(document.querySelectorAll<HTMLElement>(".list li[data-ip]"));
  if (map && rows.length) {
    const f = field(map, innerWidth < 600 ? 420 : 600, (w, h) => ({ r: Math.min(w * 0.44, h * 0.44), x: w / 2, y: h / 2 }));
    const own = rows.filter(r => r.dataset.layer !== "whole");
    const rings = [own.filter(r => r.dataset.layer === "ground"), own.filter(r => r.dataset.layer === "sight"), own.filter(r => r.dataset.layer !== "ground" && r.dataset.layer !== "sight")];
    // the middle parts are a little larger than their share, so that the ground can be seen
    const weight = rings.map((r, i) => r.length * (i < 2 ? 1.6 : 1)), sum = weight.reduce((a, b) => a + b, 0);
    const part = f.dots.map(d => {
      let from = 0;
      for (const [i, ring] of rings.entries()) { const to = from + weight[i] / sum; if (ring.length && d.r * d.r <= to + 1e-9) return ring[Math.min(ring.length - 1, Math.floor(d.a / TAU * ring.length))].dataset.ip; from = to; }
      return "";
    });
    let now: HTMLElement | null = null;
    const show = (row: HTMLElement | null) => {
      if (row === now) return;
      now?.classList.remove("on"); now = row; row?.classList.add("on");
      const id = row?.dataset.ip, near = new Set((row?.dataset.near ?? "").split(" ")), whole = row?.dataset.layer === "whole";
      f.dots.forEach((d, i) => f.set(d, !row ? 0 : whole || part[i] === id ? 1 : near.has(part[i] || "-") ? 2 : 0));
    };
    // the row nearest to the reading line; a mouse or the keyboard may point at another
    let pointed = false;
    const read = () => {
      pointed = false;
      const side = map.clientHeight > innerHeight * 0.8, line = side ? innerHeight * 0.46 : map.getBoundingClientRect().bottom + (innerHeight - map.getBoundingClientRect().bottom) * 0.36;
      let best: HTMLElement | null = null, least = Infinity;
      for (const r of rows) { const b = r.getBoundingClientRect(), off = b.top > line ? b.top - line : b.bottom < line ? line - b.bottom : 0; if (off < least) { least = off; best = r; } }
      // above the first name nothing is read yet; after the last one the field stays as it was left
      show(least < innerHeight * 0.3 || rows[0].getBoundingClientRect().top < line ? best : null);
    };
    let queued = false;
    const later = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; read(); }); } };
    addEventListener("scroll", later, { passive: true }); addEventListener("resize", later); read();
    for (const r of rows) {
      r.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") { pointed = true; show(r); } });
      r.addEventListener("focusin", () => { pointed = true; show(r); });
      r.addEventListener("click", () => show(r));
    }
    document.querySelector(".list")?.addEventListener("pointerleave", () => { if (pointed) read(); });
  }
}
