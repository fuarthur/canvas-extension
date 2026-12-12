import {hasValidLog} from './block-progress.js';
import {validLanguage} from './i18n.js';
import {defaultTheme,validTheme,normalizeTheme} from './themes.js';
import {appearanceAccountKey,loadInitialAppearance,normalizeThemeScope,validThemeScope,saveThemeScope} from './appearance.js';
import {defaultSettings,validateSettings,validateSchedule,validMinutes} from './planning-settings.js';
import {validDay,dayCount,validInstant} from './dates.js';
export {validInstant} from './dates.js';
import {validItemKey,validTarget,defaultTaskPreferences,validateTaskPreferences} from './tasks.js';
import {defaultReminderSettings,validateReminderSettings} from './reminder-settings.js';
import {newId} from './ui.js';
import {focusStorageKey,nextFocus,validFocus} from './focus.js';
const serialQueues=new WeakMap();
// Live content pages share Canvas's origin, so Web Locks serialize their
// read/compare/write transactions. The fallback keeps store instances ordered
// in runtimes without Web Locks (including the test storage adapter).
export function serialized(scope,name,operation,locks=globalThis.navigator?.locks){
  if(locks)return locks.request(name,async()=>operation());
  let queues=serialQueues.get(scope);if(!queues){queues=new Map();serialQueues.set(scope,queues);}
  const next=(queues.get(name)||Promise.resolve()).then(operation);
  const tail=next.catch(()=>{});queues.set(name,tail);
  tail.then(()=>{if(queues.get(name)===tail)queues.delete(name);});return next;
}
const writeVersion=()=>newId('ver');
// Only the loading screen uses this hint. Verified Canvas identity still owns all account data.
export async function loadInitialTheme(storageArea,hostname){
  return (await loadInitialAppearance(storageArea,hostname)).theme;
}
export function createPlannerStore(storageArea, hostname, userId) {
  const prefix = `canvas-planner:${hostname}:${userId}:`;
  const focusKey = focusStorageKey(hostname,userId);
  const readFocus = entries => validFocus(entries[focusKey]) ? entries[focusKey] : null;
  const startKey = itemKey => `${prefix}start:${itemKey}`;
  const completedKey = itemKey => `${prefix}completed:${itemKey}`;
  const versionKey=key=>`${prefix}task-version:${key.slice(prefix.length)}`;
  const transaction=operation=>serialized(storageArea,`${prefix}task-mutations`,operation);
  const writeField=(key,value)=>transaction(()=>storageArea.set({[key]:value,[versionKey(key)]:writeVersion()}));
  function parseUserState(entries){
    const state = { starts: {}, completed: {} };
    const selection = entries[`${prefix}calendars`];
    if (Array.isArray(selection)) state.selectedCalendars = selection.filter(code => typeof code === 'string' && /^(user|course|group|account)_\d+$/.test(code));
    for (const [key, value] of Object.entries(entries)) {
      if (key.startsWith(`${prefix}start:`) && typeof value === 'string') state.starts[key.slice(`${prefix}start:`.length)] = value;
      else if (key.startsWith(`${prefix}completed:`) && value === true) state.completed[key.slice(`${prefix}completed:`.length)] = true;
    }
    return state;
  }
  function parsePlanningState(entries){
    const state = {focus:readFocus(entries),settings:defaultSettings(),estimates:{},targets:{},taskPreferences:defaultTaskPreferences(),singleSessions:{},allowSplitting:{},plans:{},warnings:[]};
    if(entries[`${prefix}settings:v1`] != null) {
      let saved=entries[`${prefix}settings:v1`];
      if(saved?.reminders!=null&&!validateReminderSettings(saved.reminders).value){
        saved={...saved,reminders:defaultReminderSettings()};state.warnings.push('Saved reminder settings are invalid; reminders are off.');
      }
      const checked=validateSettings(saved);
      if(checked.value)state.settings=checked.value;else state.warnings.push('Saved planning settings are invalid; using defaults.');
    }
    state.settings.language=validLanguage(entries[`${prefix}language`])?entries[`${prefix}language`]:'en';
    const theme=entries[`${prefix}theme:v1`];
    state.theme=theme==null?defaultTheme():normalizeTheme(theme);
    if(theme!=null&&!validTheme(theme))state.warnings.push('Saved appearance settings are invalid; using defaults.');
    const themeScope=entries[`${prefix}theme-scope:v1`];
    state.themeScope=normalizeThemeScope(themeScope);
    if(themeScope!=null&&!validThemeScope(themeScope))state.warnings.push('Saved theme scope is invalid; using Planning tab only.');
    state.taskPreferences=validateTaskPreferences(entries[`${prefix}task-preferences`]);
    for(const [key,value] of Object.entries(entries)){
      if(!key.startsWith(prefix))continue;
      const suffix=key.slice(prefix.length);
      if(suffix.startsWith('estimate:')&&validMinutes(value))state.estimates[suffix.slice(9)]=value;
      if(suffix.startsWith('target:')&&validTarget(value))state.targets[suffix.slice(7)]=value;
      if(suffix.startsWith('single-session:')&&value===true)state.singleSessions[suffix.slice(15)]=true;
      if(suffix.startsWith('allow-splitting:')&&value===true)state.allowSplitting[suffix.slice(16)]=true;
      if(suffix.startsWith('plan:')){
        if(isPlanRecord(value)&&value.id===suffix.slice(5))state.plans[value.id]=value;
        else state.warnings.push(`Saved plan ${suffix.slice(5)} cannot be read; its record was preserved.`);
      }
    }
    return state;
  }

  return {
    async load() { return parseUserState(await storageArea.get(null)); },
    async loadAll() {
      const entries = await storageArea.get(null);
      return { userState: parseUserState(entries), planningState: parsePlanningState(entries) };
    },
    async setStart(itemKey, day) {
      if (day == null) await storageArea.remove(startKey(itemKey));
      else await storageArea.set({ [startKey(itemKey)]: day });
    },
    async setCompleted(itemKey, completed) {
      await writeField(completedKey(itemKey),Boolean(completed));
    },
    async loadPlanningState() { return parsePlanningState(await storageArea.get(null)); },
    updateFocus(expectedId,action,nowMs=Date.now()){
      return serialized(storageArea,focusKey,async()=>{
        const current=readFocus(await storageArea.get(focusKey));
        if((current?.id??null)!==expectedId)throw new Error('Focus changed in another tab. Try again.');
        const next=nextFocus(current,action,nowMs,newId('focus'));
        if(next)await storageArea.set({[focusKey]:next});
        else await storageArea.remove(focusKey);
        return next;
      });
    },
    async setLanguage(language){if(!validLanguage(language))throw new Error('Unsupported language.');await storageArea.set({[`${prefix}language`]:language});},
    async rememberAppearance(){await storageArea.set({[appearanceAccountKey(hostname)]:String(userId)});},
    async setTheme(value){if(!validTheme(value))throw new Error('Choose a valid theme and six-digit hex colors.');await storageArea.set({[`${prefix}theme:v1`]:normalizeTheme(value),[appearanceAccountKey(hostname)]:String(userId)});},
    setThemeScope(value){return saveThemeScope(storageArea,hostname,userId,value);},
    async setTaskPreferences(value){await storageArea.set({[`${prefix}task-preferences`]:validateTaskPreferences(value)});},
    async applyTaskBatch(itemKeys,patch){
      if(!Array.isArray(itemKeys)||!itemKeys.length||itemKeys.some(key=>!validItemKey(key)))throw new Error('Select valid tasks.');
      if(!patch||!Object.keys(patch).length||Object.keys(patch).some(key=>!['completed','estimate','target'].includes(key)))throw new Error('Invalid task change.');
      if(Object.hasOwn(patch,'completed')&&typeof patch.completed!=='boolean')throw new Error('Invalid completion state.');
      if(Object.hasOwn(patch,'estimate')&&patch.estimate!=null&&!validMinutes(patch.estimate))throw new Error('Estimate must be 1–1440 whole minutes.');
      if(Object.hasOwn(patch,'target')&&patch.target!=null&&!validTarget(patch.target))throw new Error('Choose a valid planned finish date and time.');
      return transaction(async()=>{
        const before={},after={},versions={},writes={},entries=await storageArea.get(null);
        for(const itemKey of new Set(itemKeys))for(const [field,value] of Object.entries(patch)){
          const key=`${prefix}${field==='target'?'target':field==='estimate'?'estimate':'completed'}:${itemKey}`;
          before[key]=entries[key]??null;after[key]=value??null;
          versions[key]=writeVersion();writes[key]=after[key];writes[versionKey(key)]=versions[key];
        }
        await storageArea.set(writes);return {prefix,before,after,versions};
      });
    },
    async undoTaskBatch(token){
      if(token?.prefix!==prefix)throw new Error('Canvas account changed. Open the planner again.');
      return transaction(async()=>{
        const entries=await storageArea.get(null),restore={};let skipped=0,restored=0;
        for(const [key,value] of Object.entries(token.after)){
          if(!key.startsWith(prefix))throw new Error('Invalid task change.');
          if(entries[versionKey(key)]===token.versions?.[key]&&JSON.stringify(entries[key]??null)===JSON.stringify(value)){
            restore[key]=token.before[key]??null;restore[versionKey(key)]=writeVersion();restored++;
          }else skipped++;
        }
        if(restored)await storageArea.set(restore);return {restored,skipped};
      });
    },
    async setSettings(settings){const checked=validateSettings(settings);if(!checked.value)throw new Error(checked.errors.join(' '));await storageArea.set({[`${prefix}settings:v1`]:checked.value});},
    async setEstimate(itemKey,minutes){if(minutes!=null&&!validMinutes(minutes))throw new Error('Estimate must be 1–1440 whole minutes.');await writeField(`${prefix}estimate:${itemKey}`,minutes??null);},
    async setSingleSession(itemKey,value){if(value)await storageArea.set({[`${prefix}single-session:${itemKey}`]:true});else await storageArea.remove(`${prefix}single-session:${itemKey}`);},
    async setAllowSplitting(itemKey,value){if(!validItemKey(itemKey)||typeof value!=='boolean')throw new Error('Choose a task and whether to allow splitting.');await writeField(`${prefix}allow-splitting:${itemKey}`,value);},
    async setSelectedCalendars(codes) {
      await storageArea.set({ [`${prefix}calendars`]: [...new Set(codes)] });
    }
  };
}

export const validPlanId=id=>typeof id==='string'&&/^[A-Za-z0-9_-]{1,100}$/.test(id);
export {validItemKey};
export function isPlanRecord(p){
 if(!p||p.schemaVersion!==1||!validPlanId(p.id)||typeof p.name!=='string'||!p.name.trim()||p.name.length>120||!Number.isInteger(p.revision)||p.revision<0||!validInstant(p.createdAt)||!validInstant(p.updatedAt)||!validDay(p.range?.startDate)||!validDay(p.range?.endDate)||p.range.endDate<p.range.startDate||typeof p.timeZone!=='string'||validateSchedule(p.schedule).length||!p.tasks||typeof p.tasks!=='object'||Array.isArray(p.tasks)||!Array.isArray(p.segments))return false;
 if(dayCount(p.range.startDate,p.range.endDate)>180)return false;
 if(p.nonSplitThresholdMinutes!=null&&!validMinutes(p.nonSplitThresholdMinutes))return false;
 try {new Intl.DateTimeFormat('en',{timeZone:p.timeZone});}catch{return false;}
 for(const [key,t] of Object.entries(p.tasks))if(!validItemKey(key)||t?.key!==key||!['event','assignment'].includes(t.type)||typeof t.title!=='string'||!validMinutes(t.estimateMinutes)||!Array.isArray(t.contextCodes)||!Array.isArray(t.contexts)||typeof t.singleSession!=='boolean')return false;
 for(const t of Object.values(p.tasks))if(t.allowSplitting!=null&&typeof t.allowSplitting!=='boolean')return false;
 const ids=new Set();for(const s of p.segments){if(!s||!validPlanId(s.id)||ids.has(s.id)||!p.tasks[s.itemKey]||!validInstant(s.startAt)||!validInstant(s.endAt)||Date.parse(s.endAt)<=Date.parse(s.startAt)||typeof s.locked!=='boolean'||!Number.isFinite(s.order))return false;
  if(Object.hasOwn(s,'loggedAt')&&(!hasValidLog(s)||p.tasks[s.itemKey].type!=='assignment'))return false;
  ids.add(s.id);}
 return true;
}
