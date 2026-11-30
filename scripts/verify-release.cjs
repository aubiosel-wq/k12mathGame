const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const github = 'https://github.com/aubiosel-wq/k12mathGame.git';
const production = new URL('https://k12mathgame.vercel.app/');
const command = (file, args) => execFileSync(file, args, { cwd: root, encoding: 'utf8', timeout: 20_000 }).trim();
const git = (...args) => command('git', args);

function productionDeployment() {
  // Inspect by the public alias and read sourceCommit, which Vercel inspect --json omits.
  const args = ['api', '/v13/deployments/' + production.hostname, '--scope', 'rock-jp', '--non-interactive'];
  if (process.env.MATHLANDS_VERCEL_CONFIG) args.push('--global-config', process.env.MATHLANDS_VERCEL_CONFIG);
  return JSON.parse(command(process.env.MATHLANDS_VERCEL_CLI || 'vercel', args));
}

async function verify(previousRevision, releaseRevision) {
  const previousSha = git('rev-parse', '--verify', '--end-of-options', previousRevision + '^{commit}');
  const releaseSha = git('rev-parse', '--verify', '--end-of-options', releaseRevision + '^{commit}');
  const artifacts = path.join(root, 'release-results');
  mkdirSync(artifacts, { recursive: true });
  const output = mkdtempSync(path.join(artifacts, releaseSha.slice(0, 12) + '-'));
  const report = {
    checkedAt: new Date().toISOString(), previousSha, releaseSha, productionUrl: production.href,
    status: 'failed', assets: [], smoke: { status: 'not-run' }
  };

  try {
    git('merge-base', '--is-ancestor', previousSha, releaseSha);
    report.githubMainSha = git('ls-remote', '--exit-code', github, 'refs/heads/main').split(/\s+/)[0];
    assert.equal(report.githubMainSha, releaseSha, 'GitHub main must point to the release revision.');

    const deployment = productionDeployment();
    report.deploymentId = deployment.id;
    report.deploymentUrl = 'https://' + deployment.url;
    report.deploymentSourceSha = deployment.meta?.sourceCommit;
    assert.equal(deployment.name, 'k12mathgame');
    assert.equal(deployment.target, 'production');
    assert.equal(deployment.readyState, 'READY');
    assert.ok(deployment.alias?.includes(production.hostname), 'The deployment must serve the production domain.');
    assert.equal(report.deploymentSourceSha, releaseSha, 'The production deployment must identify the release revision.');

    const changed = git('diff', '--name-only', '--no-renames', '-z', previousSha, releaseSha, '--', 'dist/');
    for (const file of changed.split('\0').filter(Boolean)) {
      const asset = file.slice('dist/'.length).split('/').map(encodeURIComponent).join('/');
      const url = new URL(asset, production);
      const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(20_000) });
      const blob = releaseSha + ':' + file;
      const inRelease = spawnSync('git', ['cat-file', '-e', blob], { cwd: root }).status === 0;
      if (!inRelease) {
        assert.equal(response.status, 404, 'Removed file is still publicly available: ' + url);
        report.assets.push({ file, removed: true });
        continue;
      }
      assert.equal(response.status, 200, 'Unable to load ' + url);
      const actual = Buffer.from(await response.arrayBuffer());
      const expectedBlob = git('rev-parse', blob);
      const actualBlob = execFileSync('git', ['hash-object', '--stdin'], { cwd: root, input: actual, encoding: 'utf8' }).trim();
      assert.equal(actualBlob, expectedBlob, 'Production bytes differ for ' + url);
      report.assets.push({ file, sha256: createHash('sha256').update(actual).digest('hex') });
    }

    const smokeResult = path.join(output, 'playwright.json');
    report.smoke = { status: 'failed' };
    const smoke = spawnSync(process.execPath, [require.resolve('@playwright/test/cli'), 'test',
      'tests/navigation-relay.spec.cjs', '--reporter=list,json', '--output', path.join(output, 'smoke')], {
      cwd: root, stdio: 'inherit', timeout: 195_000,
      env: { ...process.env, MATHLANDS_BASE_URL: production.href, PLAYWRIGHT_JSON_OUTPUT_FILE: smokeResult }
    });
    report.smoke.exitCode = smoke.status;
    if (smoke.error) throw smoke.error;
    if (existsSync(smokeResult)) {
      const { expected, unexpected, skipped, flaky, duration } = JSON.parse(readFileSync(smokeResult, 'utf8')).stats;
      Object.assign(report.smoke, { passed: expected, failed: unexpected, skipped, flaky, durationMs: duration });
    }
    const { passed, failed, skipped, flaky } = report.smoke;
    assert.ok(smoke.status === 0 && passed > 0 && !failed && !skipped && !flaky, 'Production smoke tests must pass and exit cleanly.');
    report.smoke.status = 'passed';
    assert.equal(productionDeployment().id, deployment.id, 'The production deployment changed during verification.');
    report.status = 'passed';
  } catch (error) {
    report.error = error.message;
    process.exitCode = 1;
  }

  const reportPath = path.join(output, 'verification.json');
  writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n');
  console.log(`Release verification ${report.status}. Record: ${reportPath}`);
  if (report.error) console.error(report.error);
}

const [previousRevision, releaseRevision] = process.argv.slice(2);
if (!previousRevision || !releaseRevision) {
  console.error('Usage: pnpm run verify:release <previous-revision> <release-revision>');
  process.exitCode = 1;
} else {
  verify(previousRevision, releaseRevision).catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
