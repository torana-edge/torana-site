import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';

export function blockedFindings(report) {
  assert.ok(report && !report.error && report.auditReportVersion === 2
    && report.vulnerabilities && typeof report.vulnerabilities === 'object'
    && !Array.isArray(report.vulnerabilities), 'Unsupported or failed npm audit report');
  return Object.values(report.vulnerabilities).filter(finding => {
    assert.ok(['info', 'low', 'moderate', 'high', 'critical'].includes(finding?.severity),
      'Missing or unexpected audit severity');
    return ['high', 'critical'].includes(finding.severity);
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const {default: config} = await import('../astro.config.mjs');
  assert.ok(config.output === 'static' && !config.adapter, 'Expected a static site without a server adapter');
  const audit = spawnSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['audit', '--json'], {encoding: 'utf8', timeout: 120000});
  assert.ok(!audit.error && [0, 1].includes(audit.status), 'npm audit did not produce a valid report');
  const report = JSON.parse(audit.stdout);
  const failures = blockedFindings(report);
  if (failures.length) {
    console.error(JSON.stringify(failures, null, 2));
    process.exitCode = 1;
  } else {
    console.log('No high/critical findings.');
  }
}
