# Mathlands regression checks

Run these commands from `mathlands/`.

```sh
node --test tests/*.test.cjs
pnpm install --frozen-lockfile
pnpm exec playwright install chromium
pnpm run test:browser
```

The first command uses Node alone. The browser suite starts a temporary local
server with Python 3 and opens fresh browser profiles. To use an existing Google
Chrome installation, run `MATHLANDS_BROWSER=chrome pnpm run test:browser` in place
of the last two commands. If port 4188 is busy, set `MATHLANDS_TEST_PORT` to a free
port.

- The Node suite covers both lantern patterns, every carried measurement, all
  possible sky tallies, legacy saves, repeated submissions, all three targeted
  misconceptions, fraction arithmetic, line plots, and the evidence rules.
- The browser suite plays both lantern patterns through the finale at 390 px. It
  checks navigation by keyboard, a Measure Mesa reload, the Fraction Isles
  lesson detour and draft recovery, and the unlocked finale after reload. It
  also checks common-denominator construction, scaling and sharing, measuring
  and plotting fractional lengths, and ordinary lesson feedback and focus.

To explore the same paths manually, serve `dist/` and open `/#relay`.
The fraction sequence starts at `/#lesson/3-fractions`. The arithmetic lessons
open directly at `/#lesson/4-fraction-sum` and `/#lesson/5-fraction-add`.
The scaling and sharing lessons open at `/#lesson/5-fraction-product` and
`/#lesson/5-fraction-divide`.
The line plot workshop opens at `/#lesson/5-plots`.
