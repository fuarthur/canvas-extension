import {validDay,dayCount,dateKey,addDays} from './dates.js';
import {calendarLoadingRange,normalizeCalendarLoading,visibleCalendarRange} from './calendar-loading.js';
import {createCalendarCache,SNAPSHOT_RETENTION_MS} from './calendar-cache.js';
const ORIGIN = 'https://canvas.illinois.edu';
const CACHE_MS = 5 * 60 * 1000;

export function createCanvasLoader({ fetchImpl = fetch, readSelection, readLoadingSettings, storageArea, hostname, now = Date.now } = {}) {
  const cache = new Map();
  const snapshots = new Map();
  const pending = new Map();
  const generations = new Map();
  const persistentCache=createCalendarCache(storageArea,hostname);
  let active = 0;
  const waiting = [];
  const limitedFetch = async (...args) => {
    if (active >= 6) await new Promise(resolve => waiting.push(resolve));
    else active++;
    try { return await fetchImpl(...args); }
    finally {
      if (waiting.length) waiting.shift()();
      else active--;
    }
  };
  return (month, options = {}) => loadCanvasSnapshot({ fetchImpl: limitedFetch, readSelection, readLoadingSettings, persistentCache, now, cache, snapshots, pending, generations, month, ...options });
}

export class CanvasApiError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'CanvasApiError';
    this.code = code;
  }
}

function validateProfile(profile) {
  let message;
  if (!profile || !/^\d+$/.test(String(profile.id))) message = 'Canvas did not identify the signed-in user.';
  else {
    try {
      if (typeof profile.time_zone !== 'string' || !profile.time_zone) throw new Error();
      new Intl.DateTimeFormat('en', {timeZone: profile.time_zone});
    } catch { message = 'Invalid Canvas account time zone. Check your Canvas profile and reload.'; }
  }
  if (message) {
    const error = new CanvasApiError('DATA', message);
    error.invalidateIdentity = true;
    throw error;
  }
  return profile;
}

function safeUrl(value) {
  const url = new URL(value, ORIGIN);
  if (url.origin !== ORIGIN) throw new CanvasApiError('DATA', 'Canvas returned a link outside its site.');
  return url;
}

async function getJson(fetchImpl, url) {
  const requestUrl = safeUrl(url);
  const endpoint = `${requestUrl.pathname}${requestUrl.searchParams.has('type') ? ` (${requestUrl.searchParams.get('type')})` : ''}`;
  const response = await fetchImpl(requestUrl.href, {
    credentials: 'include',
    headers: { Accept: 'application/json' }
  });
  if (response.status === 401) {
    throw new CanvasApiError('AUTH', `Canvas rejected ${endpoint} (401). Please sign in and try again.`);
  }
  if (response.status === 403) {
    throw new CanvasApiError('FORBIDDEN', `Canvas denied access to ${endpoint} (403).`);
  }
  if (!response.ok) throw new CanvasApiError('HTTP', `Canvas request failed (${response.status}).`);
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new CanvasApiError('AUTH', 'Canvas returned a sign-in page instead of calendar data.');
  }
  let body;
  try {
    body = await response.json();
  } catch {
    throw new CanvasApiError('DATA', 'Canvas returned invalid JSON.');
  }
  return { body, link: response.headers.get('link') };
}

export async function fetchCanvasProfile(fetchImpl=fetch){
 const profile=(await getJson(fetchImpl,`${ORIGIN}/api/v1/users/self/profile`)).body;
 return validateProfile(profile);
}

export async function loadCanvasReminderSnapshot({fetchImpl=fetch,profile,selectedCalendars,now=Date.now,maxLeadMinutes,cache=new Map()}){
 if(!/^\d+$/.test(String(profile?.id))||!Number.isInteger(maxLeadMinutes)||maxLeadMinutes<1||maxLeadMinutes>43200)throw new CanvasApiError('DATA','Invalid reminder data range.');
 let startDate,endDate;
 try{new Intl.DateTimeFormat('en',{timeZone:profile.time_zone});startDate=dateKey(now(),profile.time_zone);endDate=addDays(dateKey(now()+maxLeadMinutes*60000,profile.time_zone),1);}
 catch{throw new CanvasApiError('DATA','Invalid Canvas account time zone.');}
 if(!validDay(startDate)||!validDay(endDate))throw new CanvasApiError('DATA','Invalid reminder data range.');
 return fetchSnapshotData({fetchImpl,profile,userId:String(profile.id),savedSelection:selectedCalendars,cache,now,retryUnavailable:true,range:{startDate,endDate},types:['assignment']});
}

function nextLink(link) {
  if (!link) return null;
  for (const part of link.split(',')) {
    if (/\brel\s*=\s*"?next"?/i.test(part)) {
      return part.match(/<([^>]+)>/)?.[1] ?? null;
    }
  }
  return null;
}

export async function fetchPages(fetchImpl, url, listKey = null) {
  const rows = [];
  const seen = new Set();
  let next = safeUrl(url).href;
  while (next) {
    if (seen.has(next)) throw new CanvasApiError('DATA', 'Canvas pagination repeated a page.');
    seen.add(next);
    const { body, link } = await getJson(fetchImpl, next);
    const page = Array.isArray(body) ? body : listKey && body?.[listKey];
    if (!Array.isArray(page)) throw new CanvasApiError('DATA', 'Canvas returned a list in an unexpected format.');
    rows.push(...page);
    next = nextLink(link) ? safeUrl(nextLink(link)).href : null;
  }
  return rows;
}

function chunks(values, size) {
  const result = [];
  for (let index = 0; index < values.length; index += size) result.push(values.slice(index, index + size));
  return result;
}

function assignmentIdentity(record) {
  const id = String(record.id).replace(/^assignment_/, '');
  const courseId = String(record.context_code ?? '').match(/^course_(\d+)$/)?.[1];
  return /^\d+$/.test(id) && courseId ? { id, courseId } : null;
}

// One inaccessible context makes Canvas reject the entire batch. Isolate it
// without hiding failures from the other endpoints or treating 401 as partial data.
async function fetchCalendarBatch(fetchImpl, type, codes, range) {
  const url = new URL('/api/v1/calendar_events', ORIGIN);
  url.searchParams.set('type', type);
  url.searchParams.set('start_date', range.startDate);
  url.searchParams.set('end_date', range.endDate);
  url.searchParams.set('per_page', '100');
  if (type === 'assignment') url.searchParams.append('include[]', 'submission');
  for (const code of codes) url.searchParams.append('context_codes[]', code);
  try {
    return { rows: await fetchPages(fetchImpl, url.href), denied: [], readable: true };
  } catch (error) {
    if (!(error instanceof CanvasApiError) || error.code !== 'FORBIDDEN') throw error;
    if (codes.length === 1) return { rows: [], denied: codes, readable: false };
    const middle = Math.ceil(codes.length / 2);
    const [left, right] = await Promise.all([
      fetchCalendarBatch(fetchImpl, type, codes.slice(0, middle), range),
      fetchCalendarBatch(fetchImpl, type, codes.slice(middle), range)
    ]);
    return { rows: [...left.rows, ...right.rows], denied: [...left.denied, ...right.denied], readable: left.readable || right.readable };
  }
}

export async function loadCanvasSnapshot({ fetchImpl = fetch, month, readSelection, readLoadingSettings, persistentCache, cache = new Map(), snapshots = new Map(), pending = new Map(), generations = new Map(), now = Date.now, force = false, onCached, onPartial, retryUnavailable = false, range: requestedRange }) {
  try {calendarLoadingRange(month);}catch {throw new CanvasApiError('DATA','Invalid calendar month.');}
  if(requestedRange&&(!validDay(requestedRange.startDate)||!validDay(requestedRange.endDate)||requestedRange.endDate<requestedRange.startDate||dayCount(requestedRange.startDate,requestedRange.endDate)>732))throw new CanvasApiError('DATA','Invalid planning date range.');
  let profile;
  try { profile = (await getJson(fetchImpl, `${ORIGIN}/api/v1/users/self/profile`)).body; }
  catch(error) { if(error.code==='AUTH'){snapshots.clear();cache.clear();pending.clear();generations.clear();await persistentCache?.clear().catch(()=>{});} throw error; }
  validateProfile(profile);
  const userId = String(profile.id);
  let savedSelection,loadingSettings;
  try { [savedSelection,loadingSettings] = await Promise.all([readSelection?.(profile.id),readLoadingSettings?.(profile.id)]); }
  catch(error) { error.snapshot = {profile,contexts:[],selectedCalendars:[],unavailableCalendars:[],events:[],assignments:[],range:null,warnings:[]}; throw error; }
  const selectionKey = JSON.stringify(Array.isArray(savedSelection) ? [...new Set(savedSelection)].sort() : null);
  const normalizedLoading=normalizeCalendarLoading(loadingSettings);
  const configuredRange=calendarLoadingRange(month,normalizedLoading);
  // Buffered extra semesters overlap adjacent terms. Coverage of the viewed
  // month alone must not turn a Summer buffer into an incomplete Fall load.
  const policyKey=JSON.stringify([normalizedLoading,normalizedLoading.mode==='semester'?configuredRange:null]);
  const range=requestedRange||configuredRange;
  const key = JSON.stringify([userId, selectionKey, policyKey, range.startDate, range.endDate]);
  // Read only after Canvas has verified the current account. Storage failures
  // affect the optional cache, never access to fresh Canvas data.
  const ticket=await persistentCache?.begin(userId).catch(()=>null);
  const persisted=await persistentCache?.read(userId,now(),ticket).catch(()=>null);
  if(persisted) {
    const persistedKey=JSON.stringify([userId,persisted.selectionKey,persisted.policyKey,persisted.snapshot.range.startDate,persisted.snapshot.range.endDate]);
    const previous=snapshots.get(persistedKey);
    if(!previous||previous.ticket?.sequence<persisted.ticket?.sequence||(!previous.ticket&&previous.savedAt<persisted.savedAt)) {
      snapshots.delete(persistedKey);snapshots.set(persistedKey,persisted);
    }
  }
  const bypass = force || retryUnavailable;
  let reusable;
  if (!bypass) {
    const coverage = requestedRange || calendarLoadingRange(month,{mode:'months',pastMonths:0,futureMonths:0});
    reusable = [...snapshots.values()].reverse().find(entry => entry.userId === userId && entry.selectionKey === selectionKey && entry.policyKey===policyKey && (!ticket||(entry.ticket?.epoch===ticket.epoch&&entry.ticket?.userEpoch===ticket.userEpoch)) && now()-entry.savedAt<SNAPSHOT_RETENTION_MS && entry.snapshot.range.startDate <= coverage.startDate && entry.snapshot.range.endDate >= coverage.endDate);
    if (reusable) {
      const snapshot = { ...reusable.snapshot, profile };
      if (reusable.complete && reusable.expires > now()) return snapshot;
      await onCached?.(snapshot);
    }
    const inFlight=pending.get(key);
    if(inFlight&&inFlight.ticket?.epoch===ticket?.epoch&&inFlight.ticket?.userEpoch===ticket?.userEpoch)return inFlight.request;
  }
  const generationKey = JSON.stringify([userId, selectionKey,policyKey]);
  const generation = Symbol();
  generations.set(generationKey, generation);
  const requestedAt=now();
  const saveSnapshot=async(snapshot,complete)=>{
    if(generations.get(generationKey)!==generation)return;
    const savedAt=now(),entry={userId,selectionKey,policyKey,snapshot,complete,requestedAt,savedAt,expires:savedAt+CACHE_MS,ticket};
    const snapshotKey=JSON.stringify([userId,selectionKey,policyKey,snapshot.range.startDate,snapshot.range.endDate]);
    snapshots.delete(snapshotKey);snapshots.set(snapshotKey,entry);
    while(snapshots.size>24)snapshots.delete(snapshots.keys().next().value);
    await persistentCache?.write(entry).catch(()=>{});
  };
  const request = (async()=>{
    if(!bypass&&!reusable&&onPartial&&!requestedRange) {
      const firstRange=visibleCalendarRange(month,range);
      if(firstRange.startDate!==range.startDate||firstRange.endDate!==range.endDate) {
        const partial=await fetchSnapshotData({fetchImpl,profile,userId,savedSelection,cache,now,retryUnavailable,range:firstRange});
        await saveSnapshot(partial,false);
        await onPartial(partial);
      }
    }
    return fetchSnapshotData({fetchImpl, profile, userId, savedSelection, cache, now, retryUnavailable, range});
  })();
  pending.set(key, {request,ticket});
  try {
    const snapshot = await request;
    // Earlier responses must not supersede newer requests, even for other ranges.
    if (pending.get(key)?.request === request && generations.get(generationKey) === generation) {
      await saveSnapshot(snapshot,true);
    }
    return snapshot;
  } catch(error) {
    if(error.code==='AUTH'){
      for(const [cacheKey,entry] of snapshots)if(entry.userId===userId)snapshots.delete(cacheKey);
      for(const cacheKey of generations.keys())if(JSON.parse(cacheKey)[0]===userId)generations.delete(cacheKey);
      for(const cacheKey of pending.keys())if(JSON.parse(cacheKey)[0]===userId)pending.delete(cacheKey);
      cache.delete(userId);await persistentCache?.clear(userId).catch(()=>{});
    }
    else error.snapshot ??= {profile,contexts:[],selectedCalendars:Array.isArray(savedSelection)?savedSelection:[],unavailableCalendars:[],events:[],assignments:[],range:null,warnings:[]};
    throw error;
  } finally {
    if(pending.get(key)?.request===request)pending.delete(key);
    if(generations.get(generationKey)===generation)generations.delete(generationKey);
  }
}

async function fetchSnapshotData({fetchImpl, profile, userId, savedSelection, cache, now, retryUnavailable, range,types=['event','assignment']}) {
  let cached = cache.get(userId);
  if (!cached || cached.expires <= now() || retryUnavailable) {
    cached = { expires: now() + CACHE_MS, denied: { event: new Set(), assignment: new Set() }, directory: Promise.all([
    fetchPages(fetchImpl, `${ORIGIN}/api/v1/courses?enrollment_state=active&per_page=100`),
    fetchPages(fetchImpl, `${ORIGIN}/api/v1/users/self/groups?per_page=100`),
    fetchPages(fetchImpl, `${ORIGIN}/api/v1/account_calendars?per_page=100`, 'account_calendars')
    ]) };
    cache.set(userId, cached);
    cached.directory.catch(() => { if (cache.get(userId) === cached) cache.delete(userId); });
  }
  const [courses, groups, accountCalendars] = await cached.directory;
  const contexts = [
    { code: `user_${profile.id}`, name: 'Personal' },
    ...courses.map(course => ({ code: `course_${course.id}`, name: course.name })),
    ...groups.map(group => ({ code: `group_${group.id}`, name: group.name })),
    ...accountCalendars.filter(calendar => calendar.visible).map(calendar => ({
      code: calendar.asset_string || `account_${calendar.id}`,
      name: calendar.name
    }))
  ];
  const uniqueContexts = [...new Map(contexts.map(context => [context.code, context])).values()];
  const selectedCalendars = uniqueContexts.map(context => context.code).filter(code => !Array.isArray(savedSelection) || savedSelection.includes(code));
  const requests = [];
  for (const type of types) {
    const readableCodes = selectedCalendars.filter(code => !cached.denied[type].has(code));
    for (const batch of chunks(readableCodes, 10)) {
      requests.push(fetchCalendarBatch(fetchImpl, type, batch, range).then(result => ({ type, ...result })));
    }
  }
  const events = [];
  const assignments = [];
  let results;
  try {
    results = await Promise.all(requests);
    for (const result of results) for (const code of result.denied) cached.denied[result.type].add(code);
    const denied = new Set(selectedCalendars.filter(code => types.some(type=>cached.denied[type].has(code))));
    if (selectedCalendars.length && !results.some(result => result.readable)) {
      const error = new CanvasApiError('FORBIDDEN', 'Canvas denied access to all selected calendars. Choose other calendars in Settings or retry access.');
      error.snapshot = { profile, contexts: uniqueContexts, selectedCalendars, unavailableCalendars: [...denied], events: [], assignments: [], range, warnings: [] };
      throw error;
    }
    const warnings = denied.size ? [
      `Some calendar data could not be loaded because Canvas denied access: ${uniqueContexts.filter(context => denied.has(context.code)).map(context => context.name || context.code).join(', ')}.`
    ] : [];
    for (const result of results) (result.type === 'event' ? events : assignments).push(...result.rows);
    const enrichedAssignments = await Promise.all(assignments.map(async record => {
      if (record.assignment && 'due_at' in record.assignment && 'unlock_at' in record.assignment) return record;
      const identity = assignmentIdentity(record);
      if (!identity) return record;
      const detail = (await getJson(fetchImpl, `${ORIGIN}/api/v1/courses/${identity.courseId}/assignments/${identity.id}`)).body;
      return { ...record, assignment: { ...record.assignment, ...detail } };
    }));
    return { profile, contexts: uniqueContexts, selectedCalendars, unavailableCalendars: [...denied], events, assignments: enrichedAssignments, range, warnings };
  } catch(error) {
    if (error.code !== 'AUTH') error.snapshot ??= { profile, contexts: uniqueContexts, selectedCalendars, unavailableCalendars: [], events: [], assignments: [], range: null, warnings: [] };
    throw error;
  }
}
