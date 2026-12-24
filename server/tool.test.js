import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getUsageLimitsTool, usageReport } from './tool.js';
import manifest from './manifest.js';

const WINDOW = { key: 'five_hour', label: '5-hour', windowMs: 18_000_000, percent: 42, resetsAt: 0 };
const REPORTED = { key: 'five_hour', label: '5-hour', percentUsed: 42, resetsAt: '1970-01-01T00:00:00.000Z' };

test('the manifest offers get_usage_limits', () => {
  assert.deepEqual(manifest.tools.map((t) => t.name), ['get_usage_limits']);
});

test('reports nothing fetched yet rather than 0%', () => {
  const report = usageReport(null);
  assert.equal(report.ok, false);
  assert.match(report.error, /No usage figures/);
  assert.deepEqual(report.windows, []);
});

test('reports the last fetch with ISO times', () => {
  assert.deepEqual(usageReport({ ok: true, windows: [WINDOW], fetchedAt: 0 }), {
    ok: true, stale: false, fetchedAt: '1970-01-01T00:00:00.000Z', windows: [REPORTED],
  });
});

test('marks figures kept after a failure as stale', () => {
  const report = usageReport({ ok: false, error: 'boom', stale: true, windows: [WINDOW], fetchedAt: 0 });
  assert.equal(report.stale, true);
  assert.equal(report.error, 'boom');
  assert.deepEqual(report.windows, [REPORTED]);
});

test('a window with no reset time stays null', () => {
  const report = usageReport({ ok: true, windows: [{ ...WINDOW, resetsAt: null }], fetchedAt: 0 });
  assert.equal(report.windows[0].resetsAt, null);
});

test('the handler reads the poller without polling', async () => {
  const tool = getUsageLimitsTool({ latest: { ok: true, windows: [WINDOW], fetchedAt: 0 }, poll: () => assert.fail('polled') });
  const res = await tool.handler();
  assert.deepEqual(JSON.parse(res.content[0].text), res.structuredContent);
  assert.deepEqual(res.structuredContent.windows, [REPORTED]);
});
