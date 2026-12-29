// Writes every generated file from the tokens, the drawings and the guide. `--check` writes nothing and fails when a file is stale.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { marked } from 'marked';
import tokens from '../ksamint/tokens/ksamint.tokens.json' with { type: 'json' };
import { COVER, cover, FORMS, GRADIENT, TONES } from '../src/ksamint.ts';
import { page } from './page.ts';

const root = new URL('../', import.meta.url), check = process.argv.includes('--check'), stale: string[] = [];
const read = (f: string) => readFileSync(new URL(f, root), 'utf8');
const json = (f: string): Record<string, any> => JSON.parse(read(f));
function write(f: string, text: string) {
  const at = new URL(f, root), old = existsSync(at) ? readFileSync(at, 'utf8') : null;
  if (old === text) return;
  if (check) { stale.push(f); return; }
  mkdirSync(dirname(at.pathname), { recursive: true });
  writeFileSync(at, text);
}
const put = (f: string, v: unknown) => write(f, JSON.stringify(v, null, 2) + '\n');
const c = Object.fromEntries(Object.entries(tokens.color).map(([k, v]) => [k, v.$value])) as Record<keyof typeof tokens.color, string>;

// ───────── CSS ─────────
const gradient = `linear-gradient(to right, ${GRADIENT.join(', ')})`;
write('ksamint/tokens/ksamint.css', `/* Generated from ksamint.tokens.json by scripts/build.ts. Do not edit. */
:root {
  color-scheme: light;
${Object.entries(c).map(([k, v]) => `  --ks-${k}: ${v};`).join('\n')}
${GRADIENT.map((v, i) => `  --ks-hue-${i + 1}: ${v};`).join('\n')}
  --ks-gradient: ${gradient};
  --ks-paper: ${c.white};
  --ks-ink: ${c.black};
  --ks-muted: ${c['grey-7']};
  --ks-surface: ${c['grey-1']};
  --ks-surface-2: ${c['grey-2']};
  --ks-line: ${c['grey-4']};
  --ks-serif: ${tokens.type.serif.$value};
  --ks-serif-hant: ${tokens.type['serif-hant'].$value};
  --ks-sans: ${tokens.type.sans.$value};
${tokens.space.scale.$value.map((v, i) => `  --ks-space-${i + 1}: ${v}px;`).join('\n')}
}
[data-theme="dark"] {
  color-scheme: dark;
${Object.entries(tokens.dark).filter(([k]) => !k.startsWith('$')).map(([k, v]) => `  --ks-${k}: ${v};`).join('\n')}
}
`);

// ───────── drawings ─────────
const files = new Set<string>();
for (const form of FORMS) for (const tone of TONES) {
  const f = `ksamint/assets/forms/${form}-${tone}.svg`; files.add(`${form}-${tone}.svg`);
  write(f, cover(form, tone, form).replace(/(viewBox="[^"]+") aria-hidden="true" focusable="false">/, `$1 role="img"><title>ksamint, ${form}, ${tone}</title><path d="M0 0H400V400H0z" fill="${COVER[tone].ground}"/>`) + '\n');
}
const dir = new URL('ksamint/assets/forms/', root);
if (existsSync(dir)) for (const f of readdirSync(dir)) if (!files.has(f)) { if (check) stale.push('extra file ' + f); else rmSync(new URL(f, dir)); }

// ───────── catalogue data ─────────  same names as before, so whatever reads them keeps working
const theme = {
  mode: 'light', primary: c.black, accent: c['grey-7'], secondary: c['grey-5'], surface: c['grey-1'], paper: c.white, ink: c.black, muted: c['grey-7'], line: c['grey-4'],
  keywords: ['black, grey, white', 'soft colour gradient', 'empty space', 'one sentence, one drawing', 'clear judgment'],
  tones: TONES, gradient: GRADIENT, gradientCss: gradient,
};
const repo = 'https://github.com/ksamint/dsys_ksamint01', description = 'IP for inquiry and verification. White, black, grey, or a gradient of many soft colours, with a great deal of empty space.';
put('data/theme.json', theme);
put('data/config.json', { ...json('data/config.json'), description, theme, designSystemUrl: repo });
const guide = read('ksamint/README.md');
const heading = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, '').trim().replace(/\s+/g, '-');
marked.use({ renderer: { heading({ tokens: t, depth, text }) { return `<h${depth} id="ksamint-guide-1-${heading(text)}">${this.parser.parseInline(t)}</h${depth}>\n`; } } });
const plain = guide.replace(/[#*`|\[\]]|\(#?[^)]*\)|-{3,}/g, ' ').replace(/\s+/g, ' ').trim();
const colors = [['paper', c.white], ['ink', c.black], ['muted', c['grey-7']], ['secondary', c['grey-5']], ['line', c['grey-4']], ['surface', c['grey-1']], ...GRADIENT.map((v, i) => [`gradient-${i + 1}`, v])].map(([key, value]) => ({ key, value }));
const board = { colors, keywords: theme.keywords, images: [] };
const images = [...files].sort().map((f) => ({ path: `ksamint/assets/forms/${f}`, url: `https://raw.githubusercontent.com/ksamint/dsys_ksamint01/main/ksamint/assets/forms/${f}`, type: 'image/svg+xml', sha256: createHash('sha256').update(check && !existsSync(new URL(f, dir)) ? '' : readFileSync(new URL(f, dir))).digest('hex') }));
put('data/assets.json', images);
const brand = json('data/brand.json');
put('data/brand.json', {
  ...brand, description, theme, designSystemUrl: repo, moodboard: board, assetKit: { ...brand.assetKit, moodboard: board },
  guides: [{ ...brand.guides[0], excerpt: plain.slice(0, 480), text: guide, html: marked.parse(guide) }, ...brand.guides.slice(1)],
  tokens: [{ path: 'ksamint/tokens/ksamint.tokens.json', format: 'json' }, { path: 'ksamint/tokens/ksamint.css', format: 'css' }],
  editablePaths: ['ksamint/README.md', 'ksamint/private/README.md', 'ksamint/tokens/ksamint.tokens.json', 'src/ksamint.ts'],
});

// ───────── the page ─────────
write('index.html', page(tokens, read('src/ksamint.ts')));

if (stale.length) { console.error(`Stale, run npm run build:\n  ${stale.join('\n  ')}`); process.exit(1); }
console.log(check ? 'Every generated file is current.' : `Built ${FORMS.length * TONES.length} drawings, the CSS, the data files and the page.`);
