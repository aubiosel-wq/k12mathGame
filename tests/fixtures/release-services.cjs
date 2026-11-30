const assert = require('node:assert/strict');
const child = require('node:child_process');
const { writeFileSync } = require('node:fs');

const fixture = JSON.parse(process.env.MATHLANDS_RELEASE_FIXTURE);
const production = 'https://k12mathgame.vercel.app/';
const execFileSync = child.execFileSync;
const spawnSync = child.spawnSync;

child.execFileSync = (file, args, options) => {
  if (file === 'git' && args[0] === 'ls-remote') {
    assert.deepEqual(args, ['ls-remote', '--exit-code', 'https://github.com/aubiosel-wq/k12mathGame.git', 'refs/heads/main']);
    return fixture.githubMainSha + '\trefs/heads/main\n';
  }
  if (file === 'vercel-fixture') {
    assert.deepEqual(args, ['api', '/v13/deployments/k12mathgame.vercel.app', '--scope', 'rock-jp', '--non-interactive']);
    return JSON.stringify(fixture.deployment);
  }
  return execFileSync(file, args, options);
};

child.spawnSync = (file, args, options) => {
  if (file !== process.execPath) return spawnSync(file, args, options);
  assert.deepEqual(args.slice(1, 4), ['test', 'tests/navigation-relay.spec.cjs', '--reporter=list,json']);
  assert.equal(options.env.MATHLANDS_BASE_URL, production);
  writeFileSync(options.env.PLAYWRIGHT_JSON_OUTPUT_FILE, JSON.stringify({
    stats: { expected: 6, unexpected: 0, skipped: 0, flaky: 0, duration: 1 }
  }));
  return { status: 0 };
};

global.fetch = async (url, options) => {
  const request = new URL(url);
  assert.equal(request.origin, new URL(production).origin);
  assert.equal(options.cache, 'no-store');
  const body = fixture.responses[request.pathname] ?? null;
  const response = new Response(body, { status: body === null ? 404 : 200 });
  Object.defineProperty(response, 'url', { value: request.href });
  return response;
};
