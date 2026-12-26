import assert from 'node:assert/strict';
import test from 'node:test';
import {blockedFindings} from './check-dependency-audit.mjs';

const report = () => ({auditReportVersion: 2, vulnerabilities: {
  'http-cache-semantics': {name: 'http-cache-semantics', severity: 'high', nodes: ['node_modules/http-cache-semantics'], via: [{url: 'https://github.com/advisories/GHSA-ch52-4w7c-c8xp'}]},
  astro: {name: 'astro', severity: 'high', nodes: ['node_modules/astro'], via: ['http-cache-semantics']},
}});
test('the former cache exception cannot suppress high findings', () => {
  assert.deepEqual(blockedFindings(report()).map(f => f.name), ['http-cache-semantics', 'astro']);
});
test('every high or critical finding is blocking', () => {
  for (const severity of ['high', 'critical']) {
    const changed = report();
    changed.vulnerabilities.other = {name: 'other', severity};
    assert.equal(blockedFindings(changed).length, 3);
  }
});
test('lower severity findings do not block a build', () => {
  for (const severity of ['info', 'low', 'moderate']) {
    assert.deepEqual(blockedFindings({auditReportVersion: 2, vulnerabilities: {other: {severity}}}), []);
  }
});
test('an invalid severity fails closed', () => {
  for (const severity of [null, undefined, 'unknown']) {
    assert.throws(() => blockedFindings({auditReportVersion: 2, vulnerabilities: {other: {severity}}}));
  }
});
test('malformed or failed reports are rejected', () => {
  for (const changed of [{}, {auditReportVersion: 3, vulnerabilities: {}},
    {auditReportVersion: 2, vulnerabilities: []}, {...report(), error: {message: 'offline'}}]) {
    assert.throws(() => blockedFindings(changed));
  }
});
test('clean reports succeed', () => {
  assert.deepEqual(blockedFindings({auditReportVersion: 2, vulnerabilities: {}}), []);
});
