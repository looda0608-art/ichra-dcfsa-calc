# ICHRA Affordability & DCFSA Calculator (2026–2027)

Free, browser-local calculator for two US employer benefit limits: the ICHRA affordability test (9.96% of household income for 2026 plan years, 10.22% for 2027) with the minimum employer contribution, FPL / rate-of-pay / W-2 safe harbors, the premium tax credit an employee can claim by opting out, and § 4980H exposure; and the dependent care FSA optimizer — the $7,500 ($3,750 MFS) household limit, the employer plan / expense / earned-income ceilings, and the trade-off against the 2026 child and dependent care credit.

Live: https://loodatools.com/ichra-dcfsa-calc/

## Files

- `index.html` — page, SEO meta, FAQ JSON-LD, GA4 (`G-T49T0RE5WC`), two hidden `.ad-slot` placeholders, `<details class="basis">` method block, ltb quickbar
- `engine.js` — pure calculation engine (browser, QuickJS, Node)
- `app.js` — UI: tabs, live inputs, result tables, checks, sticky mobile bar
- `style.css` — dark theme, responsive table→card layout at 640px
- `og.png` — 1200×675 social card
- `robots.txt`, `sitemap.xml`, `404.html`

## Tests

Run from `work/ichra-dcfsa-calc/`:

```
python3 run_tests_quickjs.py      # engine unit tests (QuickJS, no Node needed)
python3 tests/crosscheck.py       # independent Python recomputation, ~16,000 comparisons
python3 tests/verify_browser.py   # Playwright desktop 1440x800 + mobile 390x844
python3 tests/make_og.py          # regenerate og.png
```

## What it calculates

| Item | Rule used |
|---|---|
| ICHRA affordability % | 9.96% (2026, Rev. Proc. 2025-25) · 10.22% (2027, Rev. Proc. 2026-26) |
| Required contribution | Lowest-cost Silver self-only − monthly ICHRA amount |
| Minimum employer contribution | LCSP − household income × % ÷ 12 |
| FPL safe harbor | $129.89 / $162.26 / $149.31 (2026) · $135.93 / $169.91 / $156.37 (2027) per month |
| Rate-of-pay safe harbor | Hourly × 130 × % (or monthly salary × %) |
| PTC opt-out | Benchmark Silver × 12 − income × applicable % (interpolated table); 400% FPL cliff |
| § 4980H | (a) $3,340 / $3,780 · (b) $5,010 / $5,670 per employee, capped by (a) |
| DCFSA limit | $7,500 household, $3,750 MFS (2026–2027, IRC § 129 post-OBBBA, not indexed) |
| Limit stack | statutory cap · employer plan cap · qualifying expenses · lower earned income |
| Child care credit | 50% → 35% → 20% by AGI (2026), $3,000/$6,000 cap reduced by the exclusion |
| Tax math | 2026/2027 brackets and standard deduction, 6.2% SS to $184,500/$192,300, 1.45% + 0.9% Medicare, flat state rate |
