const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const verifier = path.resolve(__dirname, '../scripts/verify-release.cjs');
const services = path.join(__dirname, 'fixtures/release-services.cjs');
const criticalFiles = [
  'dist/index.html', 'dist/game.js', 'dist/starlight-relay.js', 'dist/relay-atlas.js',
  'dist/relay-encounters.js', 'dist/fraction-rail.js', 'dist/isles-workshop.js'
];
const publicPath = file => file === 'dist/index.html' ? '/' : file.slice('dist'.length);

function runRelease(t, { changes = {}, responses = {}, sourceMismatch = false } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mathlands-release-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
  const write = (file, text) => {
    const target = path.join(root, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, text);
  };
  const commit = message => {
    git('add', '--all');
    git('-c', 'user.name=Release Test', '-c', 'user.email=release@example.test',
      '-c', 'commit.gpgSign=false', 'commit', '--quiet', '-m', message);
    return git('rev-parse', 'HEAD');
  };
  git('init', '--quiet', '--initial-branch=main');
  const initial = Object.fromEntries([...criticalFiles, 'dist/retired.js'].map(file => [file, 'Tracked ' + file + '\n']));
  for (const [file, body] of Object.entries(initial)) write(file, body);
  const previous = commit('Initial release');
  for (const [file, body] of Object.entries(changes)) {
    if (body === null) fs.rmSync(path.join(root, file));
    else write(file, body);
  }
  write('release-notes.md', 'Tooling revision\n');
  const revision = commit('Release candidate');
  const tracked = { ...initial, ...changes };
  const deployment = {
    id: 'fixture-deployment', name: 'k12mathgame', target: 'production', readyState: 'READY',
    url: 'k12mathgame-fixture.vercel.app', alias: ['k12mathgame.vercel.app'],
    meta: { sourceCommit: sourceMismatch ? previous : revision }
  };

  write('dist/index.html', 'Uncommitted working copy\n');
  write('scripts/verify-release.cjs', fs.readFileSync(verifier));
  write('node_modules/@playwright/test/cli.js', '');
  const result = spawnSync(process.execPath, ['--require', services, 'scripts/verify-release.cjs', previous, revision], {
    cwd: root, encoding: 'utf8', timeout: 20_000,
    env: {
      ...process.env, MATHLANDS_VERCEL_CLI: 'vercel-fixture', MATHLANDS_VERCEL_CONFIG: '',
      MATHLANDS_RELEASE_FIXTURE: JSON.stringify({
        githubMainSha: revision, deployment,
        responses: { ...Object.fromEntries(Object.entries(tracked).map(([file, body]) => [publicPath(file), body])), ...responses }
      })
    }
  });
  if (result.error) throw result.error;
  const output = path.join(root, 'release-results');
  assert.ok(fs.existsSync(output), result.stderr || 'The verifier wrote no release record');
  const [record] = fs.readdirSync(output);
  const report = JSON.parse(fs.readFileSync(path.join(output, record, 'verification.json'), 'utf8'));
  return { result, report, tracked, previous, revision };
}

test('a tooling-only release checks tracked critical assets and runs browser smoke', t => {
  const { result, report, tracked, revision } = runRelease(t);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(report.status, 'passed');
  assert.equal(report.githubMainSha, revision);
  assert.equal(report.deploymentSourceSha, revision);
  assert.equal(report.deploymentUrl, 'https://k12mathgame-fixture.vercel.app');
  assert.equal(report.deploymentReadyState, 'READY');
  assert.deepEqual(report.deploymentAliases, ['k12mathgame.vercel.app']);
  assert.equal(report.smoke.status, 'passed');
  assert.deepEqual(report.assets.map(check => check.file), criticalFiles);
  for (const check of report.assets) {
    assert.equal(check.url, 'https://k12mathgame.vercel.app' + publicPath(check.file));
    assert.equal(check.critical, true);
    assert.equal(check.changed, false);
    assert.equal(check.status, 'passed');
    assert.equal(check.sha256, createHash('sha256').update(tracked[check.file]).digest('hex'));
  }
});

test('missing critical asset fails the release command', t => {
  const { result, report } = runRelease(t, { responses: { '/': null } });
  assert.equal(result.status, 1);
  assert.equal(report.status, 'failed');
  assert.equal(report.smoke.status, 'not-run');
  const home = report.assets.find(check => check.file === 'dist/index.html');
  assert.equal(home.status, 'failed');
  assert.equal(home.httpStatus, 404);
  assert.match(report.error, /Unable to load critical asset https:\/\/k12mathgame\.vercel\.app\//);
  assert.equal(home.error, report.error);
});

test('mismatched critical asset fails the release command', t => {
  const { result, report } = runRelease(t, { responses: { '/isles-workshop.js': 'Unexpected production bytes\n' } });
  assert.equal(result.status, 1);
  assert.equal(report.status, 'failed');
  assert.equal(report.smoke.status, 'not-run');
  const workshop = report.assets.find(check => check.file === 'dist/isles-workshop.js');
  assert.equal(workshop.status, 'failed');
  assert.equal(workshop.httpStatus, 200);
  assert.match(workshop.sha256, /^[0-9a-f]{64}$/);
  assert.notEqual(workshop.actualBlob, workshop.expectedBlob);
  assert.match(report.error, /Production bytes differ for .*\/isles-workshop\.js/);
});

test('source SHA mismatch fails the release command', t => {
  const { result, report, previous, revision } = runRelease(t, { sourceMismatch: true });
  assert.equal(result.status, 1);
  assert.equal(report.status, 'failed');
  assert.equal(report.githubMainSha, revision);
  assert.equal(report.deploymentSourceSha, previous);
  assert.equal(report.smoke.status, 'not-run');
  assert.ok(report.assets.every(check => check.status === 'not-run'));
  assert.match(report.error, /production deployment must identify the release revision/i);
});

test('a critical file removed from the release revision fails verification', t => {
  const { result, report } = runRelease(t, { changes: { 'dist/game.js': null } });
  assert.equal(result.status, 1);
  assert.equal(report.status, 'failed');
  const game = report.assets.find(check => check.file === 'dist/game.js');
  assert.equal(game.status, 'failed');
  assert.equal(game.changed, true);
  assert.match(game.error, /Critical asset dist\/game\.js is absent from the release revision/);
});

test('changed and removed files are checked alongside critical assets without duplicates', t => {
  const { result, report } = runRelease(t, {
    changes: { 'dist/game.js': 'Updated game\n', 'dist/added.js': 'New asset\n', 'dist/retired.js': null }
  });
  assert.equal(result.status, 0, result.stderr);
  const games = report.assets.filter(check => check.file === 'dist/game.js');
  assert.equal(games.length, 1);
  assert.equal(games[0].changed, true);
  assert.equal(games[0].critical, true);
  const added = report.assets.find(check => check.file === 'dist/added.js');
  assert.equal(added.status, 'passed');
  assert.equal(added.changed, true);
  assert.equal(added.critical, false);
  const retired = report.assets.find(check => check.file === 'dist/retired.js');
  assert.equal(retired.status, 'passed');
  assert.equal(retired.removed, true);
  assert.equal(retired.httpStatus, 404);
});

test('a removed file still served on the alias fails verification', t => {
  const { result, report } = runRelease(t, {
    changes: { 'dist/retired.js': null }, responses: { '/retired.js': 'Stale asset\n' }
  });
  assert.equal(result.status, 1);
  assert.equal(report.status, 'failed');
  const retired = report.assets.find(check => check.file === 'dist/retired.js');
  assert.equal(retired.status, 'failed');
  assert.equal(retired.removed, true);
  assert.equal(retired.httpStatus, 200);
  assert.match(report.error, /Expected HTTP 404 for removed asset .*\/retired\.js/);
});
