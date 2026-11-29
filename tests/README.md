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
  misconceptions, and the evidence rules.
- The browser suite plays both lantern patterns through the finale at 390 px. It
  checks navigation by keyboard, a Measure Mesa reload, the Fraction Isles
  lesson detour and draft recovery, and the unlocked finale after reload. It
  also checks the three fraction lessons and the ordinary lesson feedback focus
  and live region.

To explore the same paths manually, serve `dist/` and open `/#relay`.
The fraction lessons also open directly at `/#lesson/3-fractions`,
`/#lesson/3-equivalence`, and `/#lesson/4-equivalent`.
