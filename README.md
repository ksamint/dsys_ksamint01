# ksamint 查明 · Design system

查 is to look closely. 明 is clear, and it is also light.

![The first screen](docs/preview.png)

## Use it

| You need | Take |
|---|---|
| The rules, in English and Chinese | [ksamint/README.md](ksamint/README.md) |
| Colours, type and spacing | [ksamint.tokens.json](ksamint/tokens/ksamint.tokens.json) or [ksamint.css](ksamint/tokens/ksamint.css) |
| A drawing as a file | [ksamint/assets/forms](ksamint/assets/forms): 24 forms in black, grey and colour |
| Drawings in code | [src/ksamint.ts](src/ksamint.ts), TypeScript with no packages |
| The brand on one page | `index.html`: download it, open it, and touch the dots. Made for a phone first |
| The IPs on that page | [ksamint/ips.json](ksamint/ips.json) |
| Data for the catalogue | [data/](data): brand, theme, assets, classification |

```ts
import { cover, field, hue, toneOf } from './src/ksamint.ts';

toneOf('my-article');          // 'black', 'grey' or 'colour', always the same for this name
cover('my-article');           // its cover, as SVG
field(300, 112, 'colour');     // 300 dots, 112 of them lit
hue(200);                      // any other hue, at the same soft strength
```

## Change it

Edit the tokens, the drawings or the guide, then build. Node 22.18 or later.

```bash
npm ci
npm run build   # writes the CSS, the SVG files, data/ and index.html
npm test        # types, stale files, the colour rules, contrast
```

## Where it is used

Ksamint Writer and 岁知卡 (IP Cards) follow this repository. The catalogue at [apuch.art](https://apuch.art/brand?brand=ksamint) keeps its own copy and may still show the earlier mint version until it is updated.

## History

- **2.1.0, December 2026.** The IPs as parts of one field, 光和光, and the page made for phones.
- **2.0.0, December 2026.** Black, grey, white and the soft gradient. The random draw, the 24 forms, data as drawing.
- **1, September 2026.** Mint and deep green, imported from the IPTrust catalogue. Retired. See [data/source.json](data/source.json).
