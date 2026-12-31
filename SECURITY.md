# Security policy

## Supported versions and reporting

Only the current reviewed release candidate, 0.1.1-rc.1, is in scope. Use a
current patched stable Node.js 24 release, at least 24.24.0 and below 25.
Do not post suspected vulnerabilities publicly, send secrets, or include real
vehicle or customer data. A report should contain a synthetic minimal
reproduction, affected version and impact.

The repository is currently private. After an explicitly authorized public
release, the maintainer should enable GitHub Private vulnerability reporting
on the repository and verify the private reporting form is available. If it is
not available, do not send sensitive details in public issues; request a
private reporting channel without including vulnerability details.
The owner must confirm the reporting contact and channel activation before
public release. No personal email address is published here.

## Trust boundaries and controls

The only external boundary of the core is bounded JSON text; the example
reads only its packaged fictional file. Caller-supplied labels, rules and
vehicle fields are untrusted; no source authentication is implied.

- Spoofing/tampering: strict synthetic namespace, exact schema, duplicate
  key/ID rejection, consistent part references, full validation before decisions.
  The caller can still omit rules or forge a DEMO label. This is not a trust
  mechanism or real fitment verification.
- Information disclosure: no data storage, telemetry, network, secrets or
  personal fields; rejected data is not echoed. Valid synthetic labels are
  echoed, so do not encode sensitive data in them.
- Denial of service: bounded input length, nesting and number of rules;
  iterative duplicate-key validation, bounded output. Limits apply after
  the caller constructs a string. A hosted caller must limit request bytes
  earlier, enforce timeouts and rate limits; hosting is out of scope.
- Injection/elevation: plain result objects, no dynamic evaluation, DOM,
  database, subprocess, authentication, privileges or external integration.
  Never treat a synthetic result as a command or production permission.
- Repudiation: deterministic per-rule explanation, but no signed audit log
  or proof of authenticity. No logging of private data.

No third-party dependencies. Offline npm audit covers the empty dependency
graph, not Node.js itself. No guarantee of absence of bugs, vulnerabilities
or legal restrictions. Independent review, verified rights and exact release
contents approval remain required before publication.
