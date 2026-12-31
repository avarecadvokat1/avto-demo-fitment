# AVTO Demo Fitment

**Version 0.1.1-rc.1 · DEMO — NOT FOR REPAIR.**

A small, dependency-free example of deterministic compatibility-rule evaluation
for fictional automotive parts. It demonstrates how explicit inclusion,
exclusion, missing attributes and contradictory rules should be distinguished
instead of guessing from incomplete data.

This module deliberately uses a small synthetic-only schema and a pure rule
evaluator. It is not a production application or a drop-in replacement for a
commercial fitment engine.

## Quick start

Requirements: a current patched stable Node.js 24 release, at least 24.24.0 (but below 25), and npm. Tested on Node.js 24.24.0, npm 11.21.3.
The npm engine restriction and module import guard reject unsupported runtimes.
Keep Node.js updated with current security releases; this version floor is not a permanent guarantee of safety.
No account, API key, installation or internet connection is necessary.

```sh
npm test
npm run example
```

The example reads the bundled fictional input and prints a DEMO confirmation.
It is not a real-world recommendation.

## API

```js
import { evaluateDemoFitment } from './src/index.js';

const result = evaluateDemoFitment(JSON.stringify({
  mode: 'demo',
  dataset: 'DEMO-DATASET-EXAMPLE',
  partId: 'DEMO-PART-A',
  vehicle: { model: 'DEMO-MODEL-A', year: 2022, engine: 'DEMO-ENGINE-A' },
  rules: [{
    id: 'DEMO-RULE-A',
    effect: 'include',
    partId: 'DEMO-PART-A',
    model: 'DEMO-MODEL-A',
    startYear: 2020,
    endYear: 2024,
    engine: 'DEMO-ENGINE-A'
  }]
}));
```

The sole input is JSON **text**, not a JavaScript object. The root and each
record use exactly the demonstrated keys. Identifiers must be uppercase
synthetic identifiers with their respective DEMO-DATASET-, DEMO-PART-,
DEMO-MODEL-, DEMO-ENGINE-, or DEMO-RULE- prefix, at most 48 characters.
Vehicle fields may be null for unknown values. A rule engine value of null
means the rule imposes no engine constraint. Year ranges are inclusive,
integer and between 1900 and 2100. Duplicate member names and rule IDs,
cross-part rules, unknown keys and invalid types are rejected.
Send the entire synthetic rule set for the selected part. The module cannot
prove that the caller supplied a complete or authentic dataset.

Success includes ok=true, mode=demo, notForRepair=true, the selected dataset
and part labels, status, and an explanation for each rule. Failure includes
ok=false, mode=demo, notForRepair=true and a fixed error code, not raw input.

| Status | Meaning within the synthetic input only |
| --- | --- |
| confirmed | At least one applicable include rule, no applicable exclusion or unresolved rule |
| incompatible | At least one applicable exclude rule, no applicable inclusion or unresolved rule |
| conflict | Both inclusion and exclusion match |
| unknown | No applicable decisive evidence or an unresolved potentially applicable rule |

A definite mismatch makes that rule non-applicable even when other fields are
unknown. Conflict wins over unresolved evidence. No rules is unknown.

Errors: INVALID_INPUT, INVALID_JSON, INPUT_TOO_LARGE, TOO_MANY_RULES, DEMO_ONLY,
DUPLICATE_RULE. Limits: 65,536 UTF-16 code units, 256 rules, 16 nested containers.

## Safety and scope

No live VINs, compatibility catalogs, camera input, network services, accounts,
telemetry, persistence or payment functions. Do not enter real vehicle or
customer data. Results depend on supplied synthetic rules and do not verify
a physical vehicle, component, data source, or repair suitability.
A caller can label arbitrary data as fictional; identifiers are not proof.
No UI, hosting or remote CI is included.

See SECURITY.md for the threat model and CONTRIBUTING.md for contribution
guidelines. See LICENSE for the intended MIT license terms for this module.
This release candidate is local and staged for review, not a public release.
The package remains private for npm publication. See CHANGELOG.md for the
changes and SECURITY.md for reporting guidance.
