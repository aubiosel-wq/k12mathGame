const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const github = 'https://github.com/aubiosel-wq/k12mathGame.git';
const production = new URL('https://k12mathgame.vercel.app/');
const criticalFiles = new Set([
  'dist/index.html', 'dist/game.js', 'dist/starlight-relay.js', 'dist/relay-atlas.js',
  'dist/relay-encounters.js', 'dist/fraction-rail.js', 'dist/isles-workshop.js'
]);
const command = (file, args) => execFileSync(file, args, { cwd: root, encoding: 'utf8', timeout: 20_000 }).trim();
const git = (...args) => command('git', args);

function productionDeployment() {
  // Inspect by the public alias and read sourceCommit, which Vercel inspect --json omits.
  const args = ['api', '/v13/deployments/' + production.hostname, '--scope', 'rock-jp', '--non-interactive'];
  if (process.env.MATHLANDS_VERCEL_CONFIG) args.push('--global-config', process.env.MATHLANDS_VERCEL_CONFIG);
  return JSON.parse(command(process.env.MATHLANDS_VERCEL_CLI || 'vercel', args));
}

function planAssetChecks(previousSha, releaseSha) {
  const diff = git('diff', '--name-only', '--no-renames', '-z', previousSha, releaseSha, '--', 'dist/');
  const changedFiles = new Set(diff.split('\0').filter(Boolean));
  return [...new Set([...criticalFiles, ...changedFiles])].map(file => {
    const route = file === 'dist/index.html' ? '/' : file.slice('dist/'.length).split('/').map(encodeURIComponent).join('/');
    return {
      file, url: new URL(route, production).href,
      critical: criticalFiles.has(file), changed: changedFiles.has(file), status: 'not-run'
    };
  });
}

async function verifyAsset(check, releaseSha) {
  const entry = git('--literal-pathspecs', 'ls-tree', '--full-tree', releaseSha, '--', check.file);
  if (entry) {
    const [, type, blob] = entry.split('\t')[0].split(' ');
    assert.equal(type, 'blob', 'Expected a tracked file at ' + check.file);
    check.expectedBlob = blob;
  } else {
    assert.ok(!check.critical, 'Critical asset ' + check.file + ' is absent from the release revision ' + releaseSha);
    check.removed = true;
  }

  const response = await fetch(check.url, { cache: 'no-store', signal: AbortSignal.timeout(20_000) });
  check.httpStatus = response.status;
  check.responseUrl = response.url;
  assert.equal(new URL(response.url).origin, production.origin, 'Asset response left the production alias for ' + check.url);
  if (check.removed) {
    assert.equal(response.status, 404, 'Expected HTTP 404 for removed asset ' + check.url);
    return;
  }

  const kind = check.critical ? 'critical' : 'changed';
  assert.equal(response.status, 200, 'Unable to load ' + kind + ' asset ' + check.url);
  const bytes = Buffer.from(await response.arrayBuffer());
  check.sha256 = createHash('sha256').update(bytes).digest('hex');
  check.actualBlob = execFileSync('git', ['hash-object', '--stdin'], { cwd: root, input: bytes, encoding: 'utf8' }).trim();
  assert.equal(check.actualBlob, check.expectedBlob, 'Production bytes differ for ' + check.url);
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
    report.assets = planAssetChecks(previousSha, releaseSha);
    report.githubMainSha = git('ls-remote', '--exit-code', github, 'refs/heads/main').split(/\s+/)[0];
    assert.equal(report.githubMainSha, releaseSha, 'GitHub main must point to the release revision.');

    const deployment = productionDeployment();
    report.deploymentId = deployment.id;
    report.deploymentUrl = 'https://' + deployment.url;
    report.deploymentSourceSha = deployment.meta?.sourceCommit ?? null;
    report.deploymentTarget = deployment.target;
    report.deploymentReadyState = deployment.readyState;
    report.deploymentAliases = deployment.alias;
    assert.equal(deployment.name, 'k12mathgame');
    assert.equal(deployment.target, 'production');
    assert.equal(deployment.readyState, 'READY');
    assert.ok(deployment.alias?.includes(production.hostname), 'The deployment must serve the production domain.');
    assert.equal(report.deploymentSourceSha, releaseSha, 'The production deployment must identify the release revision.');

    for (const check of report.assets) {
      try {
        await verifyAsset(check, releaseSha);
        check.status = 'passed';
      } catch (error) {
        check.status = 'failed';
        check.error = error.message;
        throw error;
      }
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
