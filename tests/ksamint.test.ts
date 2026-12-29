import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import ips from '../ksamint/ips.json' with { type: 'json' };
import tokens from '../ksamint/tokens/ksamint.tokens.json' with { type: 'json' };
import { COVER, cover, field, FORMS, GRADIENT, hue, toneOf, tonesOf, TONES } from '../src/ksamint.ts';

const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const rgb = (hex: string) => [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255));
const light = (hex: string) => { const [r, g, b] = rgb(hex); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a: string, b: string) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
function oklch(hex: string) {
  const [r, g, b] = rgb(hex), l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return { L: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, C: Math.hypot(1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s) };
}

test('white, black and grey have no colour in them', () => {
  for (const [name, v] of Object.entries(tokens.color)) { const h = v.$value; assert.ok(h.slice(1, 3) === h.slice(3, 5) && h.slice(3, 5) === h.slice(5, 7), `${name} ${h}`); }
});
test('every hue has the same lightness and the same low strength', () => {
  for (let h = 0; h < 360; h += 3) { const { L, C } = oklch(hue(h)); assert.ok(Math.abs(L - tokens.gradient.lightness) < 0.006 && Math.abs(C - tokens.gradient.strength) < 0.006, `hue ${h}: ${L.toFixed(3)} ${C.toFixed(3)}`); }
  assert.equal(new Set(GRADIENT).size, 7);
});
test('words can be read', () => {
  assert.ok(contrast(tokens.color.black.$value, tokens.color.white.$value) >= 7);
  for (const g of ['white', 'grey-1', 'grey-2'] as const) assert.ok(contrast(tokens.color['grey-7'].$value, tokens.color[g].$value) >= 4.5, g);
  for (const [tone, v] of Object.entries(COVER)) { assert.ok(contrast(v.ink, v.ground) >= 7, tone); assert.ok(contrast(v.quiet, v.ground) >= 4.5, tone); }
  for (const p of [tokens.dark.paper, tokens.dark.surface]) { assert.ok(contrast(tokens.dark.ink, p) >= 7); assert.ok(contrast(tokens.dark.muted, p) >= 4.5); }
});
test('the draw is random, even and stays the same', () => {
  const count = new Map(TONES.map((t) => [t, 0]));
  for (let i = 0; i < 3000; i++) { const t = toneOf(`piece-${i}`); assert.equal(toneOf(`piece-${i}`), t); count.set(t, count.get(t)! + 1); }
  for (const [t, n] of count) assert.ok(n > 900 && n < 1100, `${t} ${n}`);
  const series = tonesOf('series', 200);
  for (let i = 1; i < series.length; i++) assert.notEqual(series[i], series[i - 1]);
});
test('a drawing uses the palette and nothing else', () => {
  const allowed = new Set([...Object.values(tokens.color).map((v) => v.$value), ...GRADIENT]);
  for (const f of FORMS) for (const t of TONES) for (const c of cover(f, t, f).match(/#[0-9A-F]{6}/g) ?? []) assert.ok(allowed.has(c), `${f} ${t} ${c}`);
  assert.equal(field(300, 112, 'black').split('<circle').length - 1, 300);
});
test('the guide names the same values as the tokens', () => {
  const guide = readFileSync(new URL('../ksamint/README.md', import.meta.url), 'utf8'), known = new Set([...Object.values(tokens.color).map((v) => v.$value), ...GRADIENT]);
  for (const c of guide.match(/#[0-9A-Fa-f]{6}\b/g)!) assert.ok(known.has(c), c);
  for (const c of GRADIENT) assert.equal(guide.split(c).length - 1, 2, `${c} in both languages`);
});
test('the page shows the brand and does not recite its rules', () => {
  const words = readFileSync(new URL('../index.html', import.meta.url), 'utf8').replace(/<(script|style)[\s\S]*?<\/\1>|<[^>]+>/g, ' ');
  for (const w of ['gradient', 'White, black', '渐变', '白、黑', 'soft colour', '留白']) assert.ok(!words.includes(w), w);
});
test('the list of IPs is complete in both languages and holds nothing internal', () => {
  const ids = new Set(ips.ips.map((p) => p.id)), layers = new Set(ips.layers.map((l) => l.id)), html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.equal(ids.size, ips.ips.length);
  for (const p of ips.ips as { id: string; layer: string; name: Record<string, string>; say?: Record<string, string>; site?: string; near?: string[] }[]) {
    for (const k of Object.keys(p)) assert.ok(['id', 'layer', 'name', 'say', 'site', 'near'].includes(k), `${p.id}: ${k} does not belong in a public file`);
    assert.ok(p.name.zh && p.name.en && (!p.say || (p.say.zh && p.say.en)) && layers.has(p.layer), p.id);
    assert.ok(!p.site || p.site.startsWith('https://'), p.id);
    for (const n of p.near ?? []) assert.ok(ids.has(n) && n !== p.id && ips.ips.find((x) => x.id === n)?.near?.includes(p.id), `${p.id} and ${n}`);
    assert.ok(html.includes(`data-ip="${p.id}"`), p.id);
  }
});
test('光和光 is grey, black and every colour', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.ok(html.includes('<i>光</i>和<i>光</i>') && html.includes(`linear-gradient(100deg,${GRADIENT.join(',')})`));
});
