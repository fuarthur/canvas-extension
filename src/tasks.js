import {dateKey,addDays,validDay,zonedDateTime} from './dates.js';
import {resolveEstimate} from './estimates.js';

export const validItemKey=key=>typeof key==='string'&&/^(assignment|event):[A-Za-z0-9_-]+$/.test(key);
export const defaultHistoryFilter=()=>({mode:'semester',months:4});
export const validHistoryFilter=value=>value&&['semester','months','off'].includes(value.mode)&&Number.isInteger(value.months)&&value.months>=1&&value.months<=24;
export const defaultTaskPreferences=()=>({preset:'all',status:'remaining',course:'all',type:'all',sort:'dueAsc',group:'date',query:'',showHistory:false});
export function validateTaskPreferences(value={}){
 value=value&&typeof value==='object'?value:{};
 const result=defaultTaskPreferences();
 const choices={preset:['all','overdue','today','week','completed'],status:['all','remaining','completed'],type:['all','assignment','event'],sort:['dueAsc','dueDesc','estimateAsc','estimateDesc','targetAsc','targetDesc','titleAsc','titleDesc'],group:['none','date','course','type']};
 for(const [key,options] of Object.entries(choices))if(options.includes(value[key]))result[key]=value[key];
 if(value.course==='all'||/^(course|group|user|account)_\d+$/.test(value.course))result.course=value.course;
 if(typeof value.query==='string')result.query=value.query.slice(0,200);
 result.showHistory=value.showHistory===true;return result;
}
export function historyCutoff(filter=defaultHistoryFilter(),now=new Date(),timeZone){
 const day=dateKey(now,timeZone);if(!day||filter.mode==='off')return null;
 const [year,month,date]=day.split('-').map(Number);
 if(filter.mode!=='months')return `${year}-${month>=8?'08':month>=6?'06':'01'}-01`;
 const offset=Number.isInteger(filter.months)&&filter.months>=1&&filter.months<=24?filter.months:4;
 const first=new Date(Date.UTC(year,month-1-offset,1));
 const last=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate();
 first.setUTCDate(Math.min(date,last));return first.toISOString().slice(0,10);
}
function isPastCutoff(item, cutoff, now, date) {
  return Boolean(item.type === 'assignment' && cutoff && Date.parse(item.dueAt) < new Date(now).getTime() && date < cutoff);
}
export function isHistoricalTask(item,state={},options={}){
 if(item.type!=='assignment'||!item.dueAt)return false;
 const now=options.now??new Date();const cutoff=historyCutoff(state.settings?.historyFilter,now,options.timeZone);
 return isPastCutoff(item,cutoff,now,dateKey(item.dueAt,options.timeZone));
}
export const isTaskComplete=(item,state={})=>Boolean(item.completed||state.completed?.[item.key]);
export const isOverdueTask=(item,state={},now=new Date())=>item.type==='assignment'&&!isTaskComplete(item,state)&&Date.parse(item.dueAt)<new Date(now).getTime();
export function validTarget(value){return Boolean(value&&validDay(value.day)&&(value.time==null||/^([01]\d|2[0-3]):[0-5]\d$/.test(value.time)));}
export function targetInstant(value,timeZone){return validTarget(value)?zonedDateTime(value.day,value.time||'23:59',timeZone||Intl.DateTimeFormat().resolvedOptions().timeZone):null;}
export const taskDate=item=>item.type==='assignment'?item.dueAt:item.fixedStartAt||item.startAt;
export function taskOverview(items, state, preferences = {}, options = {}) {
  const prefs = validateTaskPreferences(preferences);
  const {now = new Date(), timeZone} = options;
  const today = dateKey(now,timeZone);
  const weekEnd = addDays(today,6);
  const cutoff = historyCutoff(state.settings?.historyFilter,now,timeZone);
  const query = prefs.query.trim().toLocaleLowerCase();
  const counts = {all:0, overdue:0, today:0, week:0, completed:0};
  let history = 0;
  const rows = [];
  for (const item of new Map(items.map(item => [item.key,item])).values()) {
    const date = dateKey(taskDate(item),timeZone) || item.endDay;
    if (isPastCutoff(item,cutoff,now,date)) {
      history++;
      if (!prefs.showHistory) continue;
    }
    if (prefs.course !== 'all' && !item.contextCodes?.includes(prefs.course)) continue;
    if (prefs.type !== 'all' && item.type !== prefs.type) continue;
    if (query && !item.title.toLocaleLowerCase().includes(query)) continue;
    const complete = isTaskComplete(item,state);
    const matches = {
      all:true, completed:complete, overdue:isOverdueTask(item,state,now),
      today:date === today, week:date >= today && date <= weekEnd
    };
    if (complete) counts.completed++;
    else {
      counts.all++;
      if (matches.overdue) counts.overdue++;
      if (matches.today) counts.today++;
      if (matches.week) counts.week++;
    }
    if (!matches[prefs.preset]) continue;
    if (prefs.preset !== 'completed' && prefs.status !== 'all' && (prefs.status === 'completed') !== complete) continue;
    rows.push(item);
  }
  const order = prefs.sort.endsWith('Desc') ? -1 : 1;
  const byTitle = (a,b) => a.title.localeCompare(b.title) || a.key.localeCompare(b.key);
  if (prefs.sort === 'titleAsc') rows.sort(byTitle);
  else {
    const value = item => {
      if (prefs.sort.startsWith('estimate')) return resolveEstimate(item,state).minutes;
      if (prefs.sort.startsWith('target')) return Date.parse(targetInstant(state.targets?.[item.key],timeZone));
      return Date.parse(taskDate(item));
    };
    const values = new Map(rows.map(item => [item.key,value(item)]));
    rows.sort((a,b) => {
      const av = values.get(a.key), bv = values.get(b.key);
      if (!Number.isFinite(av) || !Number.isFinite(bv)) return Number(!Number.isFinite(av))-Number(!Number.isFinite(bv)) || byTitle(a,b);
      return (av-bv)*order || byTitle(a,b);
    });
  }
  return {rows, counts, history, cutoff};
}

export function taskList(items,state,preferences,options) {
  return taskOverview(items,state,preferences,options).rows;
}
export function taskGroup(item,group,{now=new Date(),timeZone}={}){
 if(group==='none')return '';
 if(group==='course')return item.contexts?.[0]||'Personal';
 if(group==='type')return item.type==='assignment'?'Homework':'Calendar activities';
 const today=dateKey(now,timeZone),day=dateKey(taskDate(item),timeZone)||item.endDay;
 if(!validDay(day))return 'Date unavailable';
 if(day<today)return item.type==='assignment'?(item.completed?'Earlier deadlines':'Overdue'):'Earlier activities';
 if(day===today)return 'Today';if(day===addDays(today,1))return 'Tomorrow';
 if(day<=addDays(today,6))return 'Next 7 days';return 'Later';
}
