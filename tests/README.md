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
port. The suite defaults to two workers, the setting that completed cleanly
after a higher-concurrency run stalled during teardown. A three-minute global
timeout covers the run and its teardown.

- The Node suite covers both lantern patterns, every carried measurement, all
  possible sky tallies, legacy saves, repeated submissions, all three targeted
  misconceptions, fraction arithmetic, line plots, and the evidence rules.
- The browser suite plays both lantern patterns through the finale at 390 px. It
  checks navigation by keyboard, a Measure Mesa reload, the Fraction Isles
  lesson detour and draft recovery, and the unlocked finale after reload. It
  also checks common-denominator construction, scaling and sharing, measuring
  and plotting fractional lengths, and ordinary lesson feedback and focus.
- The accessibility regressions cover the mobile drawer, focus return from
  Nell’s encounter, and one Orin submission per input method and viewport.
  Each Orin case plays the first three Firefly stops in a fresh profile.

## Production release verification

Before publishing, run both suites above and check that both exit successfully.
Note the current production revision as `previous_sha`. Push the tested commit
to `main` with a fast-forward push, then deploy an archive of that commit with
the existing project's CLI settings.

```sh
release_sha=$(git rev-parse HEAD)
release_dir=$(mktemp -d)
git archive "$release_sha" | tar -xf - -C "$release_dir"
vercel deploy "$release_dir" --prod --project k12mathgame --scope rock-jp --meta "sourceCommit=$release_sha"
pnpm run verify:release "$previous_sha" "$release_sha"
```

The verification command uses the authenticated Vercel CLI. It checks GitHub
`main`, resolves the public alias to a ready production deployment, compares
changed public assets with Git, and runs the accessibility smoke tests against
the live site. It exits nonzero if a check fails. The revision, deployment URL,
asset digests, and smoke results are recorded in `release-results/`. The same
folder contains the Playwright JSON report.

Set `MATHLANDS_BROWSER=chrome` to use installed Chrome. If needed, set
`MATHLANDS_VERCEL_CLI` to the CLI executable and `MATHLANDS_VERCEL_CONFIG` to its
global configuration directory.

## Local entry points

To explore the same paths manually, serve `dist/` and open `/#relay`.
The fraction sequence starts at `/#lesson/3-fractions`. The arithmetic lessons
open directly at `/#lesson/4-fraction-sum` and `/#lesson/5-fraction-add`.
The scaling and sharing lessons open at `/#lesson/5-fraction-product` and
`/#lesson/5-fraction-divide`.
The line plot workshop opens at `/#lesson/5-plots`.
