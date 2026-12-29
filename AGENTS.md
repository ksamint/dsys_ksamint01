# Working on the ksamint design system

This repository is **public**. It is the one source for how ksamint 查明 looks. Read the idea at the top of `ksamint/README.md` first.

- Change a value in `ksamint/tokens/ksamint.tokens.json`, a drawing in `src/ksamint.ts`, or a rule in `ksamint/README.md` (English and Chinese together). Then run `npm run build`. Never edit a generated file by hand: `data/`, `ksamint/tokens/ksamint.css`, `ksamint/assets/forms/`, `index.html`.
- Before a commit: `npm test`. It fails on a stale file, a type error, a hue that breaks the rule, or weak contrast.
- Show the idea, do not state it. `index.html` never prints a rule, a brief or a list of colours as its headline.
- `ksamint/ips.json` holds only the IPs that visitors already see on the ksamint page. Never add an internal one, a client, a role or a note.
- TypeScript only.
- Never add text or titles from unpublished articles, personal details, client material or secrets. Examples use the brand's own words, and invented numbers are marked as invented.
- There is no logo. Do not draw one.
- Apps copy from here and name this repository as their source. When a value changes here, change it in Ksamint Writer and 岁知卡 (IP Cards) too.
