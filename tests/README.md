# Mathlands regression checks

Run these commands from `mathlands/`.

```sh
node --test tests/*.test.cjs
pnpm install --frozen-lockfile
pnpm exec playwright install chromium
pnpm run test:browser
```

The first command uses Node and Git. The browser suite starts a temporary local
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

Use a standalone Node installation, pnpm, Git, installed Google Chrome, and an
authenticated Vercel CLI with access to `rock-jp`. To verify the published
tooling-only asset coverage release from a clean checkout, use its previous
production SHA `29591b08594a06736a2509176d315d4b45f1bfad`.

```sh
git clone https://github.com/aubiosel-wq/k12mathGame.git
cd k12mathGame
pnpm install --frozen-lockfile
previous_sha=29591b08594a06736a2509176d315d4b45f1bfad
release_sha=$(git rev-parse HEAD)
MATHLANDS_BROWSER=chrome pnpm run verify:release "$previous_sha" "$release_sha"
```

For a new release, capture the live source SHA before publishing. Run both
suites and check that they exit successfully, then push and deploy the tested
revision on the existing project.

```sh
(
  set -e
  set -o pipefail
  previous_sha=$(vercel api /v13/deployments/k12mathgame.vercel.app --scope rock-jp --non-interactive |
    node -e 'const sha = JSON.parse(require("node:fs").readFileSync(0, "utf8")).meta?.sourceCommit; if (!sha) throw new Error("Missing production sourceCommit"); console.log(sha)')
  node --test tests/*.test.cjs
  MATHLANDS_BROWSER=chrome pnpm run test:browser
  release_sha=$(git rev-parse HEAD)
  git push origin "$release_sha":refs/heads/main
  release_dir=$(mktemp -d)
  git archive "$release_sha" | tar -xf - -C "$release_dir"
  vercel deploy "$release_dir" --prod --project k12mathgame --scope rock-jp --meta "sourceCommit=$release_sha"
  MATHLANDS_BROWSER=chrome pnpm run verify:release "$previous_sha" "$release_sha"
)
```

The verifier requires GitHub `main` and Vercel's `sourceCommit` to match the
release SHA and requires the production alias to resolve to a `READY`
deployment. It compares all changed files in `dist/` to the release commit and
expects HTTP 404 for removed files. It also checks these critical files on
every release, even when the `dist/` trees are identical.

- `dist/index.html` at `/` and `dist/game.js` for the home page and app shell.
- `dist/starlight-relay.js`, `dist/relay-atlas.js`, and `dist/relay-encounters.js`
  for relay state, navigation, and workshop controls.
- `dist/fraction-rail.js` and `dist/isles-workshop.js` for the shared fraction
  lessons and the standalone Fraction Isles workshop.

Asset checks use tracked Git blobs and the public production alias. A failed
check stops verification before browser smoke. The JSON record in
`release-results/` gives each planned URL and its result, including HTTP
status, digests, or the reason it failed. The record also includes the GitHub
SHA, deployment URL and metadata, and the smoke-test result. The same folder
contains the Playwright JSON report when smoke ran.

If needed, set `MATHLANDS_VERCEL_CLI` to the CLI executable and
`MATHLANDS_VERCEL_CONFIG` to its global configuration directory.

### Reproduce the asset coverage gap and release failures

`git diff --name-only 661406f 29591b0 -- dist/` prints no paths. The original
verifier could report `assets: []` for that comparison even when its deployment
checks and browser smoke passed.

The following tests each run the release command against a temporary Git repo
and simulated GitHub, Vercel, and HTTP responses. They assert exit code `1`
and check the corresponding JSON failure record.

```sh
node --test --test-name-pattern='^missing critical asset fails the release command$' tests/release-verification.test.cjs
node --test --test-name-pattern='^mismatched critical asset fails the release command$' tests/release-verification.test.cjs
node --test --test-name-pattern='^source SHA mismatch fails the release command$' tests/release-verification.test.cjs
```

The fixtures return HTTP 404 for `/`, replace the response bytes for
`/isles-workshop.js` while returning HTTP 200, and return the previous SHA as
Vercel's `sourceCommit` while GitHub still reports the release SHA, respectively.

## Local entry points

To explore the same paths manually, serve `dist/` and open `/#relay`.
The fraction sequence starts at `/#lesson/3-fractions`. The arithmetic lessons
open directly at `/#lesson/4-fraction-sum` and `/#lesson/5-fraction-add`.
The scaling and sharing lessons open at `/#lesson/5-fraction-product` and
`/#lesson/5-fraction-divide`.
The line plot workshop opens at `/#lesson/5-plots`.
