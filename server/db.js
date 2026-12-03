// SQLite persistence for Planner (uses Node's built-in node:sqlite, no native deps).
//
// Each entity lives in its own table. Relationship columns (area_id, project_id, …)
// are real foreign keys, so the database refuses inconsistent links; the full object
// is kept in the `data` JSON column so new fields never need a migration.
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

const SCHEMA = `
PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;
CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT);
CREATE TABLE IF NOT EXISTS areas (
  id TEXT PRIMARY KEY, position INTEGER NOT NULL, name TEXT NOT NULL, color TEXT, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY, position INTEGER NOT NULL,
  area_id TEXT REFERENCES areas(id) ON DELETE SET NULL,
  name TEXT NOT NULL, status TEXT, deadline TEXT, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY, position INTEGER NOT NULL,
  area_id TEXT REFERENCES areas(id) ON DELETE SET NULL,
  project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
  title TEXT, date TEXT, start TEXT, "end" TEXT, color TEXT, recurring INTEGER, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS goals (
  id TEXT PRIMARY KEY, position INTEGER NOT NULL,
  area_id TEXT REFERENCES areas(id) ON DELETE SET NULL,
  project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
  title TEXT, scope TEXT, period TEXT, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY, position INTEGER NOT NULL,
  area_id TEXT REFERENCES areas(id) ON DELETE SET NULL,
  project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
  event_id TEXT REFERENCES events(id) ON DELETE SET NULL,
  title TEXT, status TEXT, priority INTEGER, date TEXT, due TEXT, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS task_goals (
  task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  goal_id TEXT NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  PRIMARY KEY (task_id, goal_id));
CREATE TABLE IF NOT EXISTS notes (
  id TEXT PRIMARY KEY, position INTEGER NOT NULL,
  area_id TEXT REFERENCES areas(id) ON DELETE SET NULL,
  project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
  event_id TEXT REFERENCES events(id) ON DELETE SET NULL,
  title TEXT, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS inbox (
  id TEXT PRIMARY KEY, position INTEGER NOT NULL, kind TEXT, text TEXT, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS planning (key TEXT PRIMARY KEY, data TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS tasks_by_date ON tasks(date);
CREATE INDEX IF NOT EXISTS events_by_date ON events(date);
`;

// Collections in insert order (parents first). `cols` maps column -> object key.
export const COLLECTIONS = {
  areas: { cols: { name: 'name', color: 'color' }, refs: {} },
  projects: { cols: { area_id: 'areaId', name: 'name', status: 'status', deadline: 'deadline' }, refs: { areaId: 'areas' } },
  events: { cols: { area_id: 'areaId', project_id: 'projectId', title: 'title', date: 'date', start: 'start', end: 'end', color: 'color', recurring: 'rec' }, refs: { areaId: 'areas', projectId: 'projects' } },
  goals: { cols: { area_id: 'areaId', project_id: 'projectId', title: 'title', scope: 'scope', period: 'period' }, refs: { areaId: 'areas', projectId: 'projects' } },
  tasks: { cols: { area_id: 'areaId', project_id: 'projectId', event_id: 'eventId', title: 'title', status: 'status', priority: 'priority', date: 'date', due: 'due' }, refs: { areaId: 'areas', projectId: 'projects', eventId: 'events' } },
  notes: { cols: { area_id: 'areaId', project_id: 'projectId', event_id: 'eventId', title: 'title' }, refs: { areaId: 'areas', projectId: 'projects', eventId: 'events' } },
  inbox: { cols: { kind: 'kind', text: 'text' }, refs: {} },
};
const PLANNING_KEYS = ['settings', 'weekly', 'monthly', 'yearly', 'priorities'];

export function openDb(file) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(SCHEMA);
  return db;
}

const colValue = (key, v) => {
  if (v == null || v === '') return null;
  if (key === 'rec') return v ? 1 : 0;
  if (typeof v === 'object') return JSON.stringify(v);
  return v;
};

/** Read the whole planner back as one state object. */
export function readState(db) {
  const rev = db.prepare("SELECT value FROM meta WHERE key='rev'").get();
  if (!rev) return { rev: 0, state: null };
  const state = { v: 1, rev: Number(rev.value) };
  for (const name of Object.keys(COLLECTIONS)) {
    state[name] = db.prepare(`SELECT data FROM ${name} ORDER BY position`).all().map(r => JSON.parse(r.data));
  }
  for (const r of db.prepare('SELECT key, data FROM planning').all()) state[r.key] = JSON.parse(r.data);
  return { rev: state.rev, state };
}

/**
 * Replace the stored planner with `state` in one transaction.
 * Dangling references (e.g. a task pointing at a deleted project) are cleared
 * so the foreign keys always hold.
 */
export function writeState(db, state, rev) {
  if (!state || typeof state !== 'object') throw new Error('state must be an object');
  const ids = {};
  for (const name of Object.keys(COLLECTIONS)) {
    if (!Array.isArray(state[name])) state[name] = [];
    state[name] = state[name].filter(o => o && typeof o.id === 'string');
    ids[name] = new Set(state[name].map(o => o.id));
  }
  // sanitize links before writing
  for (const [name, def] of Object.entries(COLLECTIONS)) {
    for (const o of state[name]) {
      for (const [key, target] of Object.entries(def.refs)) if (o[key] && !ids[target].has(o[key])) o[key] = null;
    }
  }
  for (const t of state.tasks) t.goalIds = (t.goalIds || []).filter(g => ids.goals.has(g));
  for (const e of state.events) e.taskIds = (e.taskIds || []).filter(t => ids.tasks.has(t));

  db.exec('BEGIN');
  try {
    for (const name of ['task_goals', ...Object.keys(COLLECTIONS).reverse()]) db.exec(`DELETE FROM ${name}`);
    for (const [name, def] of Object.entries(COLLECTIONS)) {
      const cols = Object.keys(def.cols);
      const sql = `INSERT INTO ${name} (id, position, ${cols.map(c => `"${c}"`).join(', ')}, data) VALUES (${['?', '?', ...cols.map(() => '?'), '?'].join(', ')})`;
      const st = db.prepare(sql);
      state[name].forEach((o, i) => {
        st.run(o.id, i, ...cols.map(c => colValue(def.cols[c], o[def.cols[c]]) ?? (c === 'name' ? '' : null)), JSON.stringify(o));
      });
    }
    const tg = db.prepare('INSERT OR IGNORE INTO task_goals (task_id, goal_id) VALUES (?, ?)');
    for (const t of state.tasks) for (const g of t.goalIds) tg.run(t.id, g);
    db.exec('DELETE FROM planning');
    const pl = db.prepare('INSERT INTO planning (key, data) VALUES (?, ?)');
    for (const k of PLANNING_KEYS) if (state[k] !== undefined) pl.run(k, JSON.stringify(state[k]));
    db.prepare("INSERT INTO meta (key, value) VALUES ('rev', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(String(rev || Date.now()));
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

/** Query one collection with optional filters (areaId, projectId, status, date, from, to). */
export function listCollection(db, name, q = {}) {
  const def = COLLECTIONS[name];
  if (!def) return null;
  const where = [], args = [];
  const colFor = key => Object.keys(def.cols).find(c => def.cols[c] === key);
  for (const key of ['areaId', 'projectId', 'eventId', 'status', 'scope', 'period', 'date', 'kind']) {
    const c = colFor(key);
    if (c && q[key] !== undefined) { where.push(`"${c}" = ?`); args.push(q[key]); }
  }
  if (colFor('date') && q.from) { where.push('date >= ?'); args.push(q.from); }
  if (colFor('date') && q.to) { where.push('date <= ?'); args.push(q.to); }
  if (name === 'tasks' && q.goalId) { where.push('id IN (SELECT task_id FROM task_goals WHERE goal_id = ?)'); args.push(q.goalId); }
  const sql = `SELECT data FROM ${name}${where.length ? ' WHERE ' + where.join(' AND ') : ''} ORDER BY position`;
  return db.prepare(sql).all(...args).map(r => JSON.parse(r.data));
}

export function getItem(db, name, id) {
  if (!COLLECTIONS[name]) return null;
  const r = db.prepare(`SELECT data FROM ${name} WHERE id = ?`).get(id);
  return r ? JSON.parse(r.data) : null;
}
