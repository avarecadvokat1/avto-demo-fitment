import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { isSupportedNodeVersion, assertSupportedNodeVersion } from '../src/runtime.js';

for (const version of ['24.24.0', '24.24.1', '24.25.0', '24.100.0']) {
  test('allows stable patched Node ' + version, () => {
    assert.equal(isSupportedNodeVersion(version), true);
    assert.doesNotThrow(() => assertSupportedNodeVersion(version));
  });
}
for (const version of ['22.24.0', '24.23.99', '24.0.0', '25.0.0', '26.15.0', '26.15.1', '24.24.0-rc.1', '24.024.0', '24.24.0\n', '', '24.24.9007199254740992']) {
  test('rejects unsupported version ' + JSON.stringify(version), () => {
    assert.equal(isSupportedNodeVersion(version), false);
    assert.throws(() => assertSupportedNodeVersion(version), /Unsupported runtime/);
  });
}
test('rejects unsupported types without coercion', () => {
  for (const version of [null, undefined, {}, 24240, {toString(){throw Error('must not call')}}]) {
    assert.equal(isSupportedNodeVersion(version), false);
    assert.throws(() => assertSupportedNodeVersion(version), /Unsupported runtime/);
  }
});
test('manifest and lockfile enforce identical version and runtime policy', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  const lock = JSON.parse(readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8'));
  const npmrc = readFileSync(new URL('../.npmrc', import.meta.url), 'utf8');
  assert.equal(pkg.version, lock.version);
  assert.equal(pkg.version, lock.packages[''].version);
  assert.equal(pkg.engines.node, '>=24.24.0 <25');
  assert.equal(lock.packages[''].engines.node, pkg.engines.node);
  assert.equal(pkg.private, true);
  assert.equal(pkg.license, 'MIT');
  assert.equal(npmrc.trim(), 'engine-strict=true');
  assert.deepEqual(Object.keys(lock.packages), ['']);
});

test('direct import succeeds on the actual supported runtime', () => {
  const code = 'await import(' + JSON.stringify(new URL('../src/index.js', import.meta.url).href) + ')';
  const child = spawnSync(process.execPath, ['--input-type=module', '--eval', code], {encoding:'utf8', timeout:10000});
  assert.equal(child.error, undefined);
  assert.equal(child.status, 0, child.stderr);
});
test('direct import fails before evaluator use with simulated unsupported runtime', () => {
  const code = 'Object.defineProperty(process.versions, "node", {value:"26.15.0"}); await import(' + JSON.stringify(new URL('../src/index.js', import.meta.url).href) + ')';
  const child = spawnSync(process.execPath, ['--input-type=module', '--eval', code], {encoding:'utf8', timeout:10000});
  assert.equal(child.error, undefined);
  assert.notEqual(child.status, 0);
  assert.match(child.stderr, /Unsupported runtime/);
});
