import {validMinutes} from './planning-settings.js';
import {validItemKey} from './tasks.js';

export const focusStorageKey = (hostname, userId) => `canvas-planner:${hostname}:${userId}:focus:v1`;
const positiveMs = (ms) => Number.isSafeInteger(ms) && ms > 0;
const validSelection = (value) => validItemKey(value.itemKey) && validMinutes(value.minutes);

export function validFocus(session) {
  if (!session || typeof session !== 'object' || Array.isArray(session)) return false;
  if (Object.keys(session).length !== (session.notify === true ? 5 : 4)) return false;
  if (typeof session.id !== 'string' || !session.id.trim() || !validSelection(session)) return false;
  if (Object.hasOwn(session, 'endsAt')) return positiveMs(session.endsAt);
  return positiveMs(session.remainingMs) && session.remainingMs <= session.minutes * 60000;
}

export function focusRemaining(session, nowMs = Date.now()) {
  if (!session) return 0;
  const remaining = session.remainingMs ?? session.endsAt - nowMs;
  return Math.max(0, Math.min(session.minutes * 60000, remaining));
}

export function nextFocus(current, action, nowMs, id) {
  if (action?.type === 'end' && current) return null;
  if (!Number.isSafeInteger(nowMs) || nowMs < 0 || nowMs > Number.MAX_SAFE_INTEGER - 86_400_000) {
    throw new Error('Invalid focus action.');
  }
  const source = action?.type === 'start' ? action : current;
  const session = {id, itemKey: source?.itemKey, minutes: source?.minutes};
  if (source?.notify === true) session.notify = true;
  if (action?.type === 'start') {
    if (current) throw new Error('Focus changed in another tab. Try again.');
    if (!validSelection(action)) throw new Error('Choose a task and 1–1440 whole minutes.');
    return {...session, endsAt: nowMs + action.minutes * 60000};
  }
  if (action?.type === 'pause') {
    const remainingMs = focusRemaining(current, nowMs);
    if (!current?.endsAt || !remainingMs) throw new Error('Only a running timer can be paused.');
    return {...session, remainingMs};
  }
  if (action?.type === 'resume') {
    if (!current?.remainingMs) throw new Error('Only a paused timer can be resumed.');
    return {...session, endsAt: nowMs + current.remainingMs};
  }
  throw new Error('Invalid focus action.');
}
