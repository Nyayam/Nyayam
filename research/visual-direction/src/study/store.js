// The study's records, kept on this device only (localStorage; nothing is sent anywhere, C3). One session per
// participant: their code (never a name), device, order, every answer with its timing, and a log of where they went.
// Research only — concept, not approved.
import { KEYS, ORDERS, tasksFor } from './protocol.js';

const SESSIONS = 'nyayam-study.sessions';
const ACTIVE = 'nyayam-study.active';
const read = (k, d) => {
  try {
    const v = window.localStorage.getItem(k);
    return v ? JSON.parse(v) : d;
  } catch {
    return d;
  }
};
const write = (k, v) => {
  try {
    window.localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* storage full or blocked: the moderator sees the session is not saved */
  }
};

export const sessions = () => read(SESSIONS, []);
export const activeId = () => read(ACTIVE, null);
export const activeSession = () => sessions().find((s) => s.id === activeId()) ?? null;
const save = (list) => write(SESSIONS, list);
export const setActive = (id) => (id ? write(ACTIVE, id) : window.localStorage.removeItem(ACTIVE));

export function deviceNow() {
  const coarse = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  return { kind: window.innerWidth < 600 || coarse ? 'phone' : 'laptop', width: window.innerWidth, height: window.innerHeight, coarse };
}

/** A new session for participant number p (their order follows from it). */
export function createSession({ p, code, device }) {
  const order = ORDERS[(p - 1) % ORDERS.length];
  const s = {
    id: `s${Date.now().toString(36)}`,
    p,
    code: code || `P${String(p).padStart(2, '0')}`,
    device: { ...deviceNow(), kind: device || deviceNow().kind },
    order: order.map((b) => ({ ...b })),
    created: new Date().toISOString(),
    block: 0,
    task: 0,
    answers: [],
    log: [],
    done: false,
  };
  save([...sessions(), s]);
  return s;
}

export function update(id, fn) {
  const list = sessions();
  const k = list.findIndex((s) => s.id === id);
  if (k < 0) return null;
  list[k] = fn({ ...list[k] });
  save(list);
  return list[k];
}

export const remove = (id) => {
  save(sessions().filter((s) => s.id !== id));
  if (activeId() === id) setActive(null);
};

export function logEvent(id, type, data = {}) {
  update(id, (s) => ({ ...s, log: [...s.log, { t: Date.now(), type, ...data }] }));
}

/** The current block and task of a session, or null when it is finished. */
export function current(s) {
  if (!s || s.done) return null;
  const block = s.order[s.block];
  if (!block) return null;
  const tasks = tasksFor(block.c);
  const task = tasks[s.task];
  return task ? { block, task, k: s.task, of: tasks.length, key: KEYS[block.n] } : null;
}

// ---------- scoring ----------
/** Automatic scores; null where a moderator must score (free text). */
export function autoScore(a) {
  const key = KEYS[a.n]?.[a.task];
  if (!key) return null;
  if (a.kind === 'truefalse') return a.value === (key.answer ? 'true' : 'false') ? 1 : 0;
  if (a.kind === 'choice') return a.value === key.answer ? 1 : 0;
  if (a.kind === 'roles') return a.roles?.law?.role === 'law' && a.roles?.explanation?.role === 'explanation' ? 1 : 0;
  return null;
}
/** Whether the clauses pointed to support the answer: at least one from the key, and none outside it. */
export function clauseScore(a) {
  const key = KEYS[a.n]?.[a.task];
  if (!key?.clauses || !a.clauses?.length) return a.kind === 'text-clauses' ? 0 : null;
  const ok = a.clauses.filter((c) => key.clauses.includes(c));
  return ok.length > 0 && ok.length === a.clauses.length ? 1 : 0;
}

// ---------- export ----------
export function toCSV(list) {
  const head = ['session', 'participant', 'device', 'width', 'block', 'condition', 'article', 'task', 'kind', 'answer', 'clauses', 'clauseScore', 'autoScore', 'moderatorScore', 'confidence', 'ms'];
  const rows = [head];
  for (const s of list) {
    for (const a of s.answers) {
      rows.push([s.id, s.code, s.device.kind, s.device.width, a.block, a.c, a.n, a.task, a.kind, a.value ?? (a.roles ? `law: ${a.roles.law?.role ?? '-'} / explanation: ${a.roles.explanation?.role ?? '-'}` : ''), (a.clauses ?? []).join(' '), clauseScore(a) ?? '', autoScore(a) ?? '', a.moderator ?? '', a.confidence ?? '', a.ms ?? '']);
    }
  }
  return rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
}

export function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
