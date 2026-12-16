// db/freshness.test.ts
import assert from 'node:assert/strict';
import test from 'node:test';
import { DAY_MS, isStale } from './freshness.ts';

test('null lastSync is always stale', () => {
  assert.equal(isStale(null, new Date('2026-12-16T12:00:00Z')), true);
});

test('data fetched less than 24 hours ago is fresh', () => {
  const lastSync = new Date('2026-12-16T10:00:00Z');
  const now = new Date(lastSync.getTime() + DAY_MS - 1000);
  assert.equal(isStale(lastSync, now), false);
});

test('data fetched exactly 24 hours ago or earlier is stale', () => {
  const lastSync = new Date('2026-12-15T10:00:00Z');
  const exactDay = new Date(lastSync.getTime() + DAY_MS);
  const older = new Date(lastSync.getTime() + DAY_MS + 60_000);
  assert.equal(isStale(lastSync, exactDay), true);
  assert.equal(isStale(lastSync, older), true);
});

test('lastSync in the future (clock moved backwards) is treated as stale', () => {
  const lastSync = new Date('2026-12-17T10:00:00Z');
  const now = new Date('2026-12-16T10:00:00Z');
  assert.equal(isStale(lastSync, now), true);
});
