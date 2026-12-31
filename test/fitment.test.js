import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateDemoFitment, LIMITS } from '../src/index.js';

const rule = (id = 'DEMO-RULE-A', effect = 'include', changes = {}) => ({
  id, effect, partId: 'DEMO-PART-A', model: 'DEMO-MODEL-A',
  startYear: 2020, endYear: 2024, engine: 'DEMO-ENGINE-A', ...changes
});
const input = (rules = [rule()], changes = {}) => ({
  mode: 'demo', dataset: 'DEMO-DATASET-A', partId: 'DEMO-PART-A',
  vehicle: { model: 'DEMO-MODEL-A', year: 2022, engine: 'DEMO-ENGINE-A' },
  rules, ...changes
});
const run = x => evaluateDemoFitment(JSON.stringify(x));
const status = (x, expected) => {
  const r = run(x);
  assert.equal(r.ok, true);
  assert.equal(r.mode, 'demo');
  assert.equal(r.notForRepair, true);
  assert.equal(r.status, expected);
  return r;
};
const invalid = (x, code = 'INVALID_INPUT') => {
  const r = run(x);
  assert.deepEqual(r, {ok:false, mode:'demo', notForRepair:true, code});
};
test('explicit inclusion', () => status(input(), 'confirmed'));
test('explicit exclusion', () => status(input([rule('DEMO-RULE-A','exclude')]), 'incompatible'));
test('contradictory matches', () => status(input([rule(),rule('DEMO-RULE-B','exclude')]), 'conflict'));
test('no rules is unknown', () => status(input([]), 'unknown'));
test('nonmatching rule is unknown, not incompatible', () => status(input([rule(undefined,undefined,{model:'DEMO-MODEL-B'})]), 'unknown'));
test('unresolved exclusion blocks confirmation', () => status(input([rule(undefined,undefined,{engine:null}),rule('DEMO-RULE-B','exclude')],{vehicle:{model:'DEMO-MODEL-A',year:2022,engine:null}}), 'unknown'));
test('unresolved inclusion blocks exclusion', () => status(input([rule(undefined,'exclude',{engine:null}),rule('DEMO-RULE-B','include')],{vehicle:{model:'DEMO-MODEL-A',year:2022,engine:null}}), 'unknown'));
test('mismatch dominates missing fields', () => {
  const r = status(input([rule(undefined,undefined,{model:'DEMO-MODEL-B'})],{vehicle:{model:'DEMO-MODEL-A',year:null,engine:null}}),'unknown');
  assert.equal(r.matches[0].outcome,'not-applicable');
});
test('conflict dominates unresolved evidence', () => status(input([rule(undefined,'include',{engine:null}),rule('DEMO-RULE-B','exclude',{engine:null}),rule('DEMO-RULE-C')],{vehicle:{model:'DEMO-MODEL-A',year:2022,engine:null}}),'conflict'));
test('lower year bound inclusive', () => status(input(undefined,{vehicle:{model:'DEMO-MODEL-A',year:2020,engine:'DEMO-ENGINE-A'}}),'confirmed'));
test('upper year bound inclusive', () => status(input(undefined,{vehicle:{model:'DEMO-MODEL-A',year:2024,engine:'DEMO-ENGINE-A'}}),'confirmed'));
test('outside year bounds', () => status(input(undefined,{vehicle:{model:'DEMO-MODEL-A',year:2025,engine:'DEMO-ENGINE-A'}}),'unknown'));
test('evidence references only synthetic identifiers', () => {
  const r=status(input(),'confirmed');
  assert.equal(r.dataset,'DEMO-DATASET-A');
  assert.equal(r.partId,'DEMO-PART-A');
  assert.deepEqual(r.matches,[{ruleId:'DEMO-RULE-A',effect:'include',outcome:'match',missing:[],mismatched:[]}]);
});
test('duplicate rule IDs rejected', () => invalid(input([rule(),rule()]),'DUPLICATE_RULE'));
test('validate entire set even if first rule matches', () => invalid(input([rule(),rule('DEMO-RULE-B','wrong')])));
test('cross-part rule rejected', () => invalid(input([rule(undefined,undefined,{partId:'DEMO-PART-B'})])));
test('real mode rejected even with empty rules', () => invalid(input([],{mode:'real'}),'DEMO_ONLY'));
test('real vehicle identifiers rejected', () => invalid(input(undefined,{vehicle:{model:'Toyota',year:2022,engine:'DEMO-ENGINE-A'}})));
test('non-demo dataset rejected', () => invalid(input(undefined,{dataset:'production'})));
test('unexpected personal fields rejected', () => invalid(input(undefined,{vin:'fictional-secret'})));
test('unexpected nested keys rejected', () => invalid(input([rule(undefined,undefined,{url:'https://example.invalid'})])));
test('array and wrong types rejected', () => { for(const x of [null,[],42,'x',input(null),input(undefined,{vehicle:[]})]) invalid(x); });
test('missing fields rejected, null is explicit unknown', () => invalid(input(undefined,{vehicle:{model:null,year:null}})));
test('inverted year bounds rejected', () => invalid(input([rule(undefined,undefined,{startYear:2025})])));
test('noninteger year rejected', () => invalid(input(undefined,{vehicle:{model:'DEMO-MODEL-A',year:2022.5,engine:null}})));
test('wildcards rejected', () => invalid(input([rule(undefined,undefined,{model:'DEMO-MODEL-*'})])));
test('newline and markup rejected', () => {for(const value of ['DEMO-PART-A\n','DEMO-PART-<script>','DEMO-PART-A\u0000']) invalid(input(undefined,{partId:value}));});
test('prototype pollution names rejected', () => {
  const x = JSON.stringify(input()).replace('"mode":"demo"','"__proto__":{"polluted":true},"mode":"demo"');
  assert.equal(evaluateDemoFitment(x).code,'INVALID_INPUT');
  assert.equal({}.polluted,undefined);
});
test('nonstring boundary does not execute accessors or coercion', () => {
  const x = {toString(){throw Error('must not call')}};
  assert.equal(evaluateDemoFitment(x).code,'INVALID_INPUT');
});
test('malformed JSON rejected without echo', () => assert.deepEqual(evaluateDemoFitment('{"broken":"private'),{ok:false,mode:'demo',notForRepair:true,code:'INVALID_JSON'}));
test('oversize JSON rejected before parse', () => assert.equal(evaluateDemoFitment(' '.repeat(LIMITS.maxChars+1)).code,'INPUT_TOO_LARGE'));
test('rule count bounded', () => invalid(input(Array.from({length:LIMITS.maxRules+1},(_,i)=>rule('DEMO-RULE-'+i))), 'TOO_MANY_RULES'));
test('maximum rule count accepted within byte budget', () => status(input(Array.from({length:LIMITS.maxRules},(_,i)=>rule('DEMO-RULE-'+i))), 'confirmed'));
test('deep unexpected nested input fails closed', () => assert.equal(evaluateDemoFitment('['.repeat(5000)+'0'+']'.repeat(5000)).code,'INVALID_INPUT'));
test('order changes do not change decision', () => {const rules=[rule(),rule('DEMO-RULE-B','exclude')];status(input(rules),'conflict');status(input([...rules].reverse()),'conflict');});
test('native JSON duplicate member semantics are explicit', () => {
 const x=JSON.stringify(input()).replace('"mode":"demo"','"mode":"real","mode":"demo"');
 assert.equal(evaluateDemoFitment(x).code,'INVALID_JSON');
});
test('escaped duplicate member names rejected', () => {
  const x = JSON.stringify(input()).replace('"mode":"demo"','"m\\u006fde":"real","mode":"demo"');
  assert.equal(evaluateDemoFitment(x).code,'INVALID_JSON');
});
test('nested duplicate members rejected', () => {
  const x = JSON.stringify(input()).replace('"year":2022','"year":2020,"year":2022');
  assert.equal(evaluateDemoFitment(x).code,'INVALID_JSON');
});
test('markup-like quoted strings do not alter nesting', () => {
  const x=JSON.stringify({...input(),unexpected:'{"mode":"demo"} []'});
  assert.equal(evaluateDemoFitment(x).code,'INVALID_INPUT');
});
test('all vehicle fields unknown cannot confirm', () => status(input(undefined,{vehicle:{model:null,year:null,engine:null}}),'unknown'));
test('missing engine does not block a genuinely unconstrained rule', () => status(input([rule(undefined,undefined,{engine:null})],{vehicle:{model:'DEMO-MODEL-A',year:2022,engine:null}}),'confirmed'));
test('large valid JSON string fails gracefully', () => assert.equal(evaluateDemoFitment(JSON.stringify('a'.repeat(65000))).code,'INVALID_INPUT'));
test('determinism for identical complete rule set', () => assert.deepEqual(run(input()),run(input())));
