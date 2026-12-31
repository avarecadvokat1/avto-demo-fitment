/**
 * Isolated OSS-03 demonstration of evidence-based fitment decisions.
 * No I/O, no genuine vehicle data, no production compatibility assertion.
 */
import { versions } from 'node:process';
import { assertSupportedNodeVersion } from './runtime.js';

assertSupportedNodeVersion(versions.node);

export const LIMITS = Object.freeze({maxChars: 65_536, maxRules: 256, maxDepth: 16});
const base = {mode:'demo', notForRepair:true};
const fail = code => ({ok:false,...base,code});
const exact = (x, keys) => x !== null && typeof x === 'object' &&
  !Array.isArray(x) && Object.keys(x).length === keys.length &&
  keys.every(k => Object.hasOwn(x,k));
const demoId = (value, kind) => typeof value === 'string' &&
  value.length <= 48 && value === value.trim() &&
  value.startsWith('DEMO-'+kind+'-') &&
  /^[A-Z0-9]+(?:-[A-Z0-9]+)*$/.test(value.slice(('DEMO-'+kind+'-').length));
const validYear = value => Number.isSafeInteger(value) && value >= 1900 && value <= 2100;

// Native JSON.parse accepts duplicate members. Reject ambiguous input explicitly.
// Input is syntax-checked first. Scan quoted strings atomically; braces inside
// them never affect nesting, and escaped keys are compared after decoding.
function checkMembers(text) {
  const tokens = /"(?:[^"\\]|\\[\s\S])*"|[{}\[\]:]/g;
  const stack = [];
  let match;
  while ((match = tokens.exec(text)) !== null) {
    const token = match[0];
    if (token === '{' || token === '[') {
      stack.push(token === '{' ? new Set() : null);
      if (stack.length > LIMITS.maxDepth) return 'INVALID_INPUT';
    } else if (token === '}' || token === ']') {
      stack.pop();
    } else if (token[0] === '"') {
      let i = tokens.lastIndex;
      while (i < text.length && /[ \t\r\n]/.test(text[i])) i++;
      if (text[i] === ':') {
        const keys = stack.at(-1);
        const key = JSON.parse(token);
        if (!keys || keys.has(key)) return 'INVALID_JSON';
        keys.add(key);
      }
    }
  }
  return null;
}
function validVehicle(v) {
  return exact(v,['model','year','engine']) &&
    (v.model === null || demoId(v.model,'MODEL')) &&
    (v.year === null || validYear(v.year)) &&
    (v.engine === null || demoId(v.engine,'ENGINE'));
}
function validRule(r, partId) {
  return exact(r,['id','effect','partId','model','startYear','endYear','engine']) &&
    demoId(r.id,'RULE') && r.partId === partId &&
    (r.effect === 'include' || r.effect === 'exclude') &&
    demoId(r.model,'MODEL') && validYear(r.startYear) &&
    validYear(r.endYear) && r.startYear <= r.endYear &&
    (r.engine === null || demoId(r.engine,'ENGINE'));
}
function matchRule(v,r) {
  const missing = [], mismatched = [];
  const compare = (key, matches) => {
    if (v[key] === null) missing.push(key);
    else if (!matches) mismatched.push(key);
  };
  compare('model',v.model === r.model);
  compare('year',v.year >= r.startYear && v.year <= r.endYear);
  if (r.engine !== null) compare('engine',v.engine === r.engine);
  return {ruleId:r.id,effect:r.effect,
    outcome:mismatched.length ? 'not-applicable' : missing.length ? 'unknown' : 'match',
    missing,mismatched};
}

/**
 * Accepts JSON text only. Returns a plain, bounded result; never echoes invalid
 * input. Caller must supply the complete synthetic rule set for the selected part.
 * The dataset label is an identifier, not authentication or proof of provenance.
 */
export function evaluateDemoFitment(text) {
  if (typeof text !== 'string') return fail('INVALID_INPUT');
  if (text.length > LIMITS.maxChars) return fail('INPUT_TOO_LARGE');
  let x;
  try { x = JSON.parse(text); } catch { return fail('INVALID_JSON'); }
  const memberError = checkMembers(text);
  if (memberError) return fail(memberError);
  if (!exact(x,['mode','dataset','partId','vehicle','rules'])) return fail('INVALID_INPUT');
  if (x.mode !== 'demo') return fail('DEMO_ONLY');
  if (!demoId(x.dataset,'DATASET') || !demoId(x.partId,'PART') ||
      !validVehicle(x.vehicle) || !Array.isArray(x.rules)) return fail('INVALID_INPUT');
  if (x.rules.length > LIMITS.maxRules) return fail('TOO_MANY_RULES');
  const ids = new Set();
  for (const r of x.rules) {
    if (!validRule(r,x.partId)) return fail('INVALID_INPUT');
    if (ids.has(r.id)) return fail('DUPLICATE_RULE');
    ids.add(r.id);
  }
  const matches = x.rules.map(r => matchRule(x.vehicle,r));
  const included = matches.some(r => r.outcome === 'match' && r.effect === 'include');
  const excluded = matches.some(r => r.outcome === 'match' && r.effect === 'exclude');
  const missing = matches.some(r => r.outcome === 'unknown');
  const status = included && excluded ? 'conflict' : missing ? 'unknown' :
    excluded ? 'incompatible' : included ? 'confirmed' : 'unknown';
  return {ok:true,...base,status,dataset:x.dataset,partId:x.partId,matches};
}
