// ksamint 查明 in code: the colours, the draw of black, grey or colour, and the drawings.
// No packages and no page needed: every function returns a string or a plain value. Colours come from the tokens file.
import tokens from '../ksamint/tokens/ksamint.tokens.json' with { type: 'json' };

export type Tone = 'black' | 'grey' | 'colour';
export const TONES: Tone[] = ['black', 'grey', 'colour'];
const C = Object.fromEntries(Object.entries(tokens.color).map(([k, v]) => [k, v.$value])) as Record<keyof typeof tokens.color, string>;

// ───────── colour ─────────
/** Any hue, 0 to 360, at ksamint's one lightness and one strength, as #RRGGBB. `lift` makes a mark slightly lighter or deeper. */
export function hue(degrees: number, lift = 0): string {
  const L = tokens.gradient.lightness + lift, t = (degrees * Math.PI) / 180, a = tokens.gradient.strength * Math.cos(t), b = tokens.gradient.strength * Math.sin(t);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
  return '#' + rgb.map((v) => { const x = Math.min(1, Math.max(0, v)); return Math.round((x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055) * 255).toString(16).padStart(2, '0'); }).join('').toUpperCase();
}
/** The seven stops of the gradient, in order. */
export const GRADIENT: string[] = tokens.gradient.hues.map((h) => hue(h));

// ───────── the draw ─────────
/** FNV-1a over the name's bytes, 32 bits. */
export function hash(s: string): number {
  let h = 0x811c9dc5;
  for (const b of new TextEncoder().encode(s)) h = Math.imul(h ^ b, 0x01000193) >>> 0;
  return h >>> 0;
}
/** One piece on its own: looks random, and is the same every time that piece is shown. */
export const toneOf = (name: string): Tone => TONES[(hash(name) >>> 8) % 3];
/** A series: no two neighbours alike. */
export function tonesOf(name: string, count: number): Tone[] {
  const out: Tone[] = [];
  for (let i = 0; i < count; i++) { const free = TONES.filter((t) => t !== out[i - 1]); out.push(free[(hash(`${name}:${i}`) >>> 8) % free.length]); }
  return out;
}

// ───────── covers: 24 forms on a 400 × 400 sheet ─────────
export const FORMS = ['disc', 'ring', 'ripples', 'half', 'arch', 'triangle', 'modules', 'stairs', 'bars', 'bands', 'loop', 'net', 'path', 'islands', 'lens', 'grid', 'split', 'wave', 'fan', 'pair', 'scale', 'quote', 'dice', 'crowd'] as const;
export type Form = (typeof FORMS)[number];
/** The ground, the words and the quiet words of a cover in each tone. */
export const COVER: Record<Tone, { ground: string; ink: string; quiet: string }> = {
  black: { ground: C.blackest, ink: C.white, quiet: C['grey-5'] },
  grey: { ground: C['grey-3'], ink: C.black, quiet: C['grey-7'] },
  colour: { ground: C.white, ink: C.black, quiet: C['grey-7'] },
};
export const formOf = (name: string): Form => FORMS[hash('form:' + name) % FORMS.length];

export function cover(name: string, tone: Tone = toneOf(name), form: Form = formOf(name)): string {
  let seed = hash('art:' + name);
  const rnd = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = (n: number) => Math.floor(rnd() * n), num = (x: number) => String(Math.round(x * 10) / 10);
  const id = `ks${hash(name + tone + form).toString(36)}`, turn = pick(4) * 90;
  const S = tone === 'colour' ? `url(#${id})` : tone === 'black' ? C.white : C.black, T = tone === 'colour' ? C.black : C['grey-6'], hole = COVER[tone].ground;
  const k = pick(GRADIENT.length), stops = GRADIENT.map((_, i) => GRADIENT[(i + k) % GRADIENT.length]), a = rnd() * Math.PI * 2, gx = Math.cos(a) * 190, gy = Math.sin(a) * 190;
  const defs = tone === 'colour' ? `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${num(200 - gx)}" y1="${num(200 - gy)}" x2="${num(200 + gx)}" y2="${num(200 + gy)}">${stops.map((c, i) => `<stop offset="${num((i / (stops.length - 1)) * 100)}%" stop-color="${c}"/>`).join('')}</linearGradient></defs>` : '';
  const circle = (x: number, y: number, r: number, f = S) => `<circle cx="${num(x)}" cy="${num(y)}" r="${num(r)}" fill="${f}"/>`;
  const path = (d: string, f = S) => `<path d="${d}" fill="${f}"/>`;
  const rect = (x: number, y: number, w: number, h: number, f = S) => path(`M${num(x)} ${num(y)}h${num(w)}v${num(h)}h${num(-w)}z`, f);
  const line = (d: string, w: number, f = S) => `<path d="${d}" fill="none" stroke="${f}" stroke-width="${w}"/>`;
  const loop = (x: number, y: number, r: number, w: number, f = S) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${f}" stroke-width="${w}"/>`;
  const spin = (s: string, deg = turn) => (deg ? `<g transform="rotate(${deg} 200 200)">${s}</g>` : s);
  const draw: Record<Form, () => string> = {
    disc: () => circle(200, 176, 132) + rect(20, 348, 360, 4, T),
    ring: () => spin(line('M310 132A130 130 0 1 1 268 90', 40)) + circle(200, 200, 26, T),
    ripples: () => [172, 128, 84].map((r, i) => loop(200, 200, r, [8, 14, 22][i])).join('') + circle(200, 200, 34, T),
    half: () => spin(path('M40 200A160 160 0 0 1 360 200z') + rect(40, 222, 320, 10, T)),
    arch: () => path('M80 372V188A120 120 0 0 1 320 188V372H252V188A52 52 0 0 0 148 188V372z') + circle(200, 344, 28, T),
    triangle: () => path('M200 44L372 344H28z') + circle(330, 86, 30, T),
    modules: () => [[36, 36], [208, 36], [36, 208], [208, 208]].map(([x, y]) => `<g transform="translate(${x} ${y}) rotate(${pick(4) * 90} 78 78)">${path('M0 0H156A156 156 0 0 1 0 156z')}</g>`).join('') + circle(200, 200, 22, T),
    stairs: () => path('M36 364V300H102V236H168V172H234V108H300V44H364V364z') + circle(66, 252, 24, T),
    bars: () => Array.from({ length: 6 }, (_, i) => { const h = 90 + pick(8) * 28; return rect(36 + i * 57, 364 - h, 38, h, i === 4 ? T : S); }).join(''),
    bands: () => line('M20 110C190 110 200 70 380 70', 64) + line('M20 176C190 176 210 210 380 210', 44) + line('M20 222C190 222 210 320 380 320', 28, T),
    loop: () => loop(140, 200, 94, 30) + loop(260, 200, 94, 30, T) + line('M206.5 133.5A94 94 0 0 1 234 200', 30),
    net: () => line('M90 96L306 130L250 316L104 266zM90 96L250 316', 8, T) + circle(90, 96, 40) + circle(306, 130, 56) + circle(250, 316, 34) + circle(104, 266, 24),
    path: () => line('M70 372V292A66 66 0 0 1 136 226H254A66 66 0 0 0 320 160V84', 44) + circle(320, 52, 30, T),
    islands: () => path('M28 250A74 74 0 0 1 176 250z') + path('M204 250A40 40 0 0 1 284 250z') + path('M306 250A28 28 0 0 1 362 250z') + rect(20, 262, 360, 4, T) + path('M28 278H176A74 40 0 0 1 28 278zM204 278H284A40 24 0 0 1 204 278z', T),
    lens: () => path('M20 200Q200 20 380 200Q200 380 20 200z') + circle(200, 200, 56, hole) + circle(200, 200, 26, T),
    grid: () => { const odd = pick(36); let o = ''; for (let i = 0; i < 36; i++) { const on = rnd() > 0.3, x = 36 + (i % 6) * 56, y = 36 + Math.floor(i / 6) * 56; if (i === odd) o += rect(x, y, 48, 48, T); else if (on) o += rect(x, y, 48, 48); } return o; },
    split: () => spin(path('M190 60A140 140 0 0 0 190 340z') + path('M210 28A140 140 0 0 1 210 308z', T), 20 + pick(3) * 20),
    wave: () => [0, 1, 2, 3, 4].map((i) => { const y = 80 + i * 60, h = 8 + i * 13; return line(`M20 ${y}Q65 ${y - h * 2} 110 ${y}T200 ${y}T290 ${y}T380 ${y}`, 14, i === 0 ? T : S); }).join(''),
    fan: () => path('M40 200L364 40V152z') + path('M40 200L364 172V228z', T) + path('M40 200L364 248V360z'),
    pair: () => path('M184 60A140 140 0 0 0 184 340z') + path('M216 60A140 140 0 0 1 216 340z', T),
    scale: () => circle(104, 156, 68) + rect(236, 88, 128, 128, T) + rect(24, 234, 352, 12) + path('M200 256L252 348H148z'),
    quote: () => [48, 216].map((x, i) => path(`M${x} 316V196A112 112 0 0 1 ${x + 112} 84H${x + 136}V136H${x + 112}A60 60 0 0 0 ${x + 54} 180H${x + 136}V316z`, i ? T : S)).join(''),
    dice: () => `<path d="M52 52H348V348H52z" fill="none" stroke="${S}" stroke-width="16"/>` + [[122, 122], [278, 122], [200, 200], [122, 278], [278, 278]].map(([x, y], i) => circle(x, y, 32, i === 2 ? T : S)).join(''),
    crowd: () => { const odd = pick(25); return Array.from({ length: 25 }, (_, i) => circle(60 + (i % 5) * 70, 60 + Math.floor(i / 5) * 70, i === odd ? 32 : 14, i === odd ? S : T)).join(''); },
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" aria-hidden="true" focusable="false">${defs}${draw[form]()}</svg>`;
}

// ───────── data: every single thing is a dot ─────────
/** `count` dots, set like the seeds of a sunflower. The first `lit` of them count and the others wait in pale grey. */
export function field(count: number, lit: number, tone: Tone, name = 'field'): string {
  const n = Math.min(1200, Math.max(1, Math.round(count))), on = Math.min(n, Math.max(0, Math.round(lit))), R = 190, step = R / Math.sqrt(n), gold = Math.PI * (3 - Math.sqrt(5)), from = hash(name) % 360, inner = step * Math.sqrt(Math.max(1, on));
  const dots = Array.from({ length: n }, (_, i) => {
    const r = step * Math.sqrt(i + 0.5), a = i * gold, x = Math.cos(a) * r, y = Math.sin(a) * r;
    const fill = i >= on ? C['grey-4'] : tone === 'colour' ? hue(from + (a * 180) / Math.PI + (r / inner) * 190, ((hash(String(i)) % 100) / 100 - 0.5) * 0.05) : tone === 'grey' ? C['grey-6'] : C.black;
    return `<circle cx="${(200 + x).toFixed(1)}" cy="${(200 + y).toFixed(1)}" r="${(step * (i >= on ? 0.46 : 0.66)).toFixed(2)}" fill="${fill}"/>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" aria-hidden="true" focusable="false">${dots.join('')}</svg>`;
}
