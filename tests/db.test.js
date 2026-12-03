import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb, readState, writeState, listCollection, getItem } from '../server/db.js';

const sample = () => ({
  settings: { name: 'Test', weekStart: 1 },
  areas: [{ id: 'a1', name: 'Health', color: '#90E696' }],
  projects: [{ id: 'p1', name: 'Run 10k', areaId: 'a1', status: 'active' }],
  events: [{ id: 'e1', title: 'Run', date: '2026-12-03', start: '07:00', end: '08:00', areaId: 'a1', projectId: 'p1', taskIds: ['t1', 'ghost'] }],
  goals: [{ id: 'g1', title: '4 runs', areaId: 'a1', scope: 'week', period: '2026-11-30' }],
  tasks: [
    { id: 't1', title: 'Morning run', areaId: 'a1', projectId: 'p1', eventId: 'e1', goalIds: ['g1'], status: 'todo', date: '2026-12-03' },
    { id: 't2', title: 'Orphan', projectId: 'deleted-project', goalIds: ['nope'], status: 'done' },
  ],
  notes: [{ id: 'n1', title: 'Plan', areaId: 'a1', eventId: 'e1' }],
  inbox: [{ id: 'i1', kind: 'idea', text: 'Buy shoes' }],
  weekly: { '2026-11-30': { focus: 'Consistency' } }, monthly: {}, yearly: {}, priorities: {},
});

test('empty database returns no state', () => {
  const db = openDb(':memory:');
  assert.deepEqual(readState(db), { rev: 0, state: null });
});

test('round-trips the whole planner', () => {
  const db = openDb(':memory:');
  writeState(db, sample(), 42);
  const { rev, state } = readState(db);
  assert.equal(rev, 42);
  assert.equal(state.tasks.length, 2);
  assert.equal(state.weekly['2026-11-30'].focus, 'Consistency');
  assert.equal(state.settings.name, 'Test');
});

test('clears dangling relationships instead of failing', () => {
  const db = openDb(':memory:');
  writeState(db, sample(), 1);
  const orphan = getItem(db, 'tasks', 't2');
  assert.equal(orphan.projectId, null);
  assert.deepEqual(orphan.goalIds, []);
  assert.deepEqual(getItem(db, 'events', 'e1').taskIds, ['t1']);
});

test('filters collections by relationship', () => {
  const db = openDb(':memory:');
  writeState(db, sample(), 1);
  assert.deepEqual(listCollection(db, 'tasks', { projectId: 'p1' }).map(t => t.id), ['t1']);
  assert.deepEqual(listCollection(db, 'tasks', { goalId: 'g1' }).map(t => t.id), ['t1']);
  assert.deepEqual(listCollection(db, 'events', { from: '2026-12-01', to: '2026-12-31' }).map(e => e.id), ['e1']);
});

test('deleting an area on the next save keeps the rest consistent', () => {
  const db = openDb(':memory:');
  writeState(db, sample(), 1);
  const s = sample();
  s.areas = [];
  writeState(db, s, 2);
  const { state } = readState(db);
  assert.equal(state.areas.length, 0);
  assert.ok(state.tasks.every(t => t.areaId == null));
  assert.equal(state.projects[0].areaId, null);
});
