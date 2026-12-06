// api/adapters.test.ts
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ShapeError,
  toAnswer,
  toResult,
  toResultList,
  toTaskList,
  toTestList,
  toTestSummary,
} from './adapters.ts';

test('_id and nrOfTasks are accepted where id and numberOfTasks are expected', () => {
  const summary = toTestSummary({
    _id: 'xyz',
    name: 'Elektronika',
    description: 'Podstawy',
    nrOfTasks: 15,
  });
  assert.deepEqual(summary, {
    id: 'xyz',
    name: 'Elektronika',
    description: 'Podstawy',
    numberOfTasks: 15,
  });
});

test('missing optional fields receive defaults while missing required fields throw ShapeError', () => {
  const summary = toTestSummary({ id: 'abc', name: 'Historia' });
  assert.equal(summary.description, '');
  assert.equal(summary.numberOfTasks, 0);

  assert.throws(() => toTestSummary({ id: 'abc' }), ShapeError);
  assert.throws(() => toTestSummary('not-an-object'), ShapeError);
});

test('wrong field type (number where string is expected) throws ShapeError', () => {
  assert.throws(() => toTestSummary({ id: 123, name: 'Test' }), ShapeError);
  assert.throws(() => toTestSummary({ id: 'a', name: 42 }), ShapeError);
});

test('one broken entry does not take the whole list down', () => {
  const list = toTestList([
    { id: 'a', name: 'First' },
    { id: 'b' },
    { id: 'c', name: 'Third' },
  ]);
  assert.equal(list.length, 2);
  assert.equal(list[0].id, 'a');
  assert.equal(list[1].id, 'c');
});

test('non-array test list throws ShapeError', () => {
  assert.throws(() => toTestList({ tests: [] }), ShapeError);
});

test('isCorrect holding truthy string "yes" is rejected (becomes false)', () => {
  const answer = toAnswer({ content: 'Odpowiedź A', isCorrect: 'yes' });
  assert.equal(answer.isCorrect, false);

  const correct = toAnswer({ content: 'Odpowiedź B', isCorrect: true });
  assert.equal(correct.isCorrect, true);
});

test('toTaskList extracts tasks from a test object and handles empty task list', () => {
  const tasks = toTaskList({
    id: 't1',
    name: 'Test',
    tasks: [
      {
        question: '2 + 2?',
        duration: 20,
        answers: [
          { content: '4', isCorrect: true },
          { content: '5', isCorrect: false },
        ],
      },
      { question: 999 }, // uszkodzone pytanie
    ],
  });
  assert.equal(tasks.length, 1);
  assert.equal(tasks[0].question, '2 + 2?');

  assert.deepEqual(toTaskList({ id: 'empty', tasks: [] }), []);
});

test('result timestamp is cut down to YYYY-MM-DD and _id is preserved as row key', () => {
  const result = toResult({
    _id: 'res-99',
    nick: 'Konrad',
    score: 8,
    total: 10,
    type: 'Historia',
    createdOn: '2026-09-22T18:45:12.000Z',
  });
  assert.equal(result.id, 'res-99');
  assert.equal(result.date, '2026-09-22');
});

test('toResultList skips broken entries', () => {
  const results = toResultList([
    { _id: '1', nick: 'Ala', score: 5, total: 5, type: 'Quiz', date: '2026-09-22' },
    { _id: '2', nick: 'Bad', score: 'five', total: 5 },
  ]);
  assert.equal(results.length, 1);
  assert.equal(results[0].id, '1');
});
