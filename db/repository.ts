// db/repository.ts
import { fetchResults, fetchTests, fetchTestTasks } from '../api/client.ts';
import type { Result } from '../data/results.ts';
import type { Task } from '../data/tasks.ts';
import type { TestSummary } from '../data/tests.ts';
import { getResults as getLocalResults } from '../storage/storage.ts';
import {
  loadTasks,
  loadTestById,
  loadTests,
  readMeta,
  saveTasks,
  saveTests,
  writeMeta,
} from './database.ts';
import { isStale } from './freshness.ts';

const LAST_TESTS_SYNC_KEY = 'tests.lastSync';

export type DataSource = 'network' | 'cache';

export type RepositoryResult<T> = {
  data: T;
  source: DataSource;
};

type TestsListener = (result: RepositoryResult<TestSummary[]>) => void;
const testsListeners = new Set<TestsListener>();

let inFlightTests: Promise<RepositoryResult<TestSummary[]>> | null = null;

export function subscribeTestsUpdated(listener: TestsListener): () => void {
  testsListeners.add(listener);
  return () => {
    testsListeners.delete(listener);
  };
}

function notifyTestsUpdated(result: RepositoryResult<TestSummary[]>): void {
  for (const listener of testsListeners) {
    listener(result);
  }
}

function parseDate(raw: string | null): Date | null {
  if (!raw) return null;
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

async function loadTestsInternal(
  force: boolean
): Promise<RepositoryResult<TestSummary[]>> {
  const stored = await loadTests();
  const lastSync = parseDate(await readMeta(LAST_TESTS_SYNC_KEY));

  if (!force && !isStale(lastSync, new Date()) && stored.length > 0) {
    return { data: stored, source: 'cache' };
  }

  try {
    const fresh = await fetchTests();
    await saveTests(fresh);
    // Data zapisywana dopiero PO udanym pobraniu i zapisie do bazy.
    await writeMeta(LAST_TESTS_SYNC_KEY, new Date().toISOString());
    const result: RepositoryResult<TestSummary[]> = {
      data: fresh,
      source: 'network',
    };
    notifyTestsUpdated(result);
    return result;
  } catch (caught: unknown) {
    // Dane z wczoraj są warte więcej niż komunikat o błędzie.
    if (stored.length > 0) {
      const fallback: RepositoryResult<TestSummary[]> = {
        data: stored,
        source: 'cache',
      };
      if (force) {
        notifyTestsUpdated(fallback);
      }
      return fallback;
    }
    throw caught;
  }
}

export async function getTestsResult(
  force = false
): Promise<RepositoryResult<TestSummary[]>> {
  if (inFlightTests) {
    if (!force) return inFlightTests;
    await inFlightTests.catch(() => undefined);
  }

  const promise = loadTestsInternal(force);
  inFlightTests = promise;
  try {
    return await promise;
  } finally {
    if (inFlightTests === promise) {
      inFlightTests = null;
    }
  }
}

export async function getTests(force = false): Promise<TestSummary[]> {
  const result = await getTestsResult(force);
  return result.data;
}

export async function getTestName(testId: string): Promise<string> {
  const test = await loadTestById(testId);
  return test ? test.name : testId;
}

export async function getTestTasksResult(
  testId: string,
  force = false
): Promise<RepositoryResult<Task[]>> {
  const metaKey = `tasks.lastSync.${testId}`;
  const stored = await loadTasks(testId);
  const lastSync = parseDate(await readMeta(metaKey));

  if (!force && stored !== null && !isStale(lastSync, new Date())) {
    return { data: stored, source: 'cache' };
  }

  try {
    const fresh = await fetchTestTasks(testId);
    await saveTasks(testId, fresh);
    await writeMeta(metaKey, new Date().toISOString());
    return { data: fresh, source: 'network' };
  } catch (caught: unknown) {
    if (stored !== null) {
      return { data: stored, source: 'cache' };
    }
    throw caught;
  }
}

export async function getResultsResult(): Promise<RepositoryResult<Result[]>> {
  try {
    const fresh = await fetchResults();
    return { data: fresh, source: 'network' };
  } catch (caught: unknown) {
    const local = await getLocalResults();
    if (local.length > 0) {
      return { data: local, source: 'cache' };
    }
    throw caught;
  }
}
