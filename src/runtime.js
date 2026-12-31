// Fail closed on unsupported runtimes, including direct Node.js imports.
export function isSupportedNodeVersion(version) {
  if (typeof version !== 'string') return false;
  const match = /^24\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/.exec(version);
  if (!match || match[0] !== version) return false;
  const minor = Number(match[1]);
  const patch = Number(match[2]);
  return Number.isSafeInteger(minor) && Number.isSafeInteger(patch) &&
    minor >= 24;
}

export function assertSupportedNodeVersion(version) {
  if (!isSupportedNodeVersion(version)) {
    throw new Error('Unsupported runtime: use a current patched stable Node.js 24 release (at least 24.24.0).');
  }
}
