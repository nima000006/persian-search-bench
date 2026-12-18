# Persian Search Bench

An offline RTL lab for checking whether Persian spelling and Unicode variants return the records a person expects. It compares a plain substring search with independently switchable rules and flags both missing matches and unexpected extras.

## Demo

Open the standalone HTML in desktop Chrome or Edge. It does not need a server or send the data anywhere. The bundled fixture contains 16 synthetic labels and 20 hand-labeled cases. The default score moves from **6/20 to 18/20** on that fixture, but separator removal also mixes «به‌روز» and «بهروز», producing two false positives. Toggle the rules and open the changed-results filter to inspect the trade-off.

For your own data, download the JSON template in the app, edit the records and expected matches, then reopen the JSON file in the app. IDs must be unique, expected IDs must exist, and each ID may occur only once per case. Use `expected: []` for no-result queries. The input caps are one megabyte, 2,000 records, and 500 cases.

## Run locally (Windows / PowerShell)

Requires Node.js 24+ and npm. From the project folder:

```powershell
npm ci
npm test
npm run build
Start-Process .\dist\index.html
```

Playwright browser checks:

```powershell
npx playwright install chromium
npm run test:browser
```

Use `npm run dev` for the Vite dev server. The build inlines CSS and JavaScript into `dist/index.html`.

## How matching works

The baseline trims and lowercases text before substring matching. The candidate adds Unicode NFC and optional rules for Arabic Yeh/Kaf, Persian/Arabic digits, a limited set of Arabic vowels and tatweel, and joiner/whitespace removal. Both operate only on temporary comparison keys; the original titles are used for display. A case passes only when the returned ID set exactly equals the expected set. The fixture is synthetic, ignores ranking, and does not measure customer demand, benchmark different search engines, or validate a production search API. Broad transliteration, stemming, fuzzy match, and coverage of Persian orthography are outside this MVP.

Examples that motivated the fixture: [PKP Persian/Arabic indexing report](https://github.com/pkp/pkp-lib/issues/13393) and [Charabia Persian support request](https://github.com/meilisearch/charabia/issues/304).
