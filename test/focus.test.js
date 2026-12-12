import test from 'node:test';
import assert from 'node:assert/strict';
import {focusRemaining,validFocus} from '../src/focus.js';
import {createPlannerStore} from '../src/storage.js';
import {memoryStorage} from './helpers/planning.js';

const store = area => createPlannerStore(area,'canvas.illinois.edu',77);
const key = 'canvas-planner:canvas.illinois.edu:77:focus:v1';
const now = Date.parse('2026-12-11T13:00:00Z');
const start = {type:'start',itemKey:'assignment:7',minutes:1};
const changed = {message:'Focus changed in another tab. Try again.'};

test('running and paused timers survive reloads, storing no task details or completion',async()=>{
  const area=memoryStorage();
  const running=await store(area).updateFocus(null,{...start,title:'Private title'},now);
  assert.deepEqual(area.entries,{[key]:{id:running.id,itemKey:'assignment:7',minutes:1,endsAt:now+60000}});
  const reloaded=(await store(area).loadAll()).planningState.focus;
  assert.equal(focusRemaining(reloaded,now+10123),49877);

  const paused=await store(area).updateFocus(reloaded.id,{type:'pause'},now+10123);
  assert.notEqual(paused.id,running.id);
  assert.deepEqual(paused,{id:paused.id,itemKey:'assignment:7',minutes:1,remainingMs:49877});
  const saved=(await store(area).loadPlanningState()).focus;
  assert.equal(focusRemaining(saved,now+900000),49877);
  const resumed=await store(area).updateFocus(saved.id,{type:'resume'},now+900000);
  assert.notEqual(resumed.id,paused.id);
  assert.deepEqual(resumed,{id:resumed.id,itemKey:'assignment:7',minutes:1,endsAt:now+949877});
  assert.equal(focusRemaining(resumed,now+949876),1);
  assert.equal(await store(area).updateFocus(resumed.id,{type:'end'}),null);
  assert.equal((await store(area).loadPlanningState()).focus,null);
  assert.deepEqual(area.entries,{});
});

test('wall clock jumps stay within the session length, and expiry waits for dismissal',async()=>{
  const area=memoryStorage(),tab=store(area);
  const session=await tab.updateFocus(null,{...start,itemKey:'event:abc-1',minutes:1440},now);
  assert.equal(focusRemaining(session,now-90000),86400000);
  assert.equal(focusRemaining(session,session.endsAt),0);
  assert.equal(focusRemaining(session,session.endsAt+90000),0);
  await assert.rejects(tab.updateFocus(session.id,{type:'pause'},session.endsAt),/running timer/);
  await assert.rejects(tab.updateFocus(null,start,session.endsAt+1),changed);
  assert.deepEqual((await store(area).loadPlanningState()).focus,session);
  assert.deepEqual((await tab.load()).completed,{});
  await tab.updateFocus(session.id,{type:'end'});
  assert.equal(focusRemaining((await tab.loadPlanningState()).focus,now),0);
});

test('simultaneous starts and stale commands never replace a newer timer',async()=>{
  const area=memoryStorage(),a=store(area),b=store(area);
  const results=await Promise.allSettled([a.updateFocus(null,start,now),b.updateFocus(null,{...start,itemKey:'event:3'},now)]);
  const winner=results.find(result=>result.status==='fulfilled');
  const loser=results.find(result=>result.status==='rejected');
  assert.ok(winner&&loser);
  assert.equal(loser.reason.message,changed.message);
  const current=winner.value;
  assert.deepEqual((await b.loadPlanningState()).focus,current);
  const paused=await b.updateFocus(current.id,{type:'pause'},now+250);
  await assert.rejects(a.updateFocus(current.id,{type:'end'}),changed);
  const resumed=await a.updateFocus(paused.id,{type:'resume'},now+500);
  await assert.rejects(b.updateFocus(current.id,{type:'pause'},now+750),changed);
  await assert.rejects(b.updateFocus(paused.id,{type:'resume'},now+750),changed);
  assert.deepEqual((await b.loadPlanningState()).focus,resumed);
});

test('different users and Canvas hosts run independent timers',async()=>{
  const area=memoryStorage(),first=store(area);
  const otherUser=createPlannerStore(area,'canvas.illinois.edu',88);
  const otherHost=createPlannerStore(area,'canvas.example.org',77);
  const running=await first.updateFocus(null,start,now);
  for(const tab of [otherUser,otherHost]){
    assert.equal((await tab.loadPlanningState()).focus,null);
    await tab.updateFocus(null,{...start,itemKey:'event:2'},now);
  }
  assert.deepEqual((await first.loadPlanningState()).focus,running);
});

test('invalid storage is ignored and can be replaced with a valid timer',async()=>{
  const area=memoryStorage(),tab=store(area);
  const record={id:'a',itemKey:'event:3',minutes:10,endsAt:now};
  assert.equal(validFocus(record),true);
  for(const value of [null,[],42,{...record,id:''},{...record,itemKey:'course:1'},{...record,minutes:0},
    {...record,minutes:1.5},{...record,minutes:1441},{...record,endsAt:NaN},{...record,endsAt:-1},
    {...record,remainingMs:1},{...record,title:'Private title'},
    {id:'b',itemKey:'event:7',minutes:1,remainingMs:60001}]){
    area.entries[key]=value;
    assert.equal(validFocus(value),false);
    assert.equal((await tab.loadPlanningState()).focus,null);
  }
  const session=await tab.updateFocus(null,start,now);
  assert.deepEqual((await tab.loadPlanningState()).focus,session);
});

test('invalid commands do not change the saved timer',async()=>{
  const area=memoryStorage(),tab=store(area);
  for(const action of [{...start,itemKey:'course:8'},{...start,minutes:0},{...start,minutes:1441},{...start,minutes:1.5},{type:'other'}]){
    await assert.rejects(tab.updateFocus(null,action,now));
  }
  assert.equal((await tab.loadPlanningState()).focus,null);
  const running=await tab.updateFocus(null,start,now);
  await assert.rejects(tab.updateFocus(running.id,{type:'resume'},now),/paused timer/);
  await assert.rejects(tab.updateFocus(running.id,start,now),changed);
  const paused=await tab.updateFocus(running.id,{type:'pause'},now+1);
  await assert.rejects(tab.updateFocus(paused.id,{type:'pause'},now+2),/running timer/);
  assert.deepEqual((await tab.loadPlanningState()).focus,paused);
});

test('a failed write permits a retry without losing elapsed time',async()=>{
  const area=memoryStorage(),tab=store(area);
  const running=await tab.updateFocus(null,start,now);
  const set=area.set;
  area.set=async()=>{throw new Error('Storage full');};
  await assert.rejects(tab.updateFocus(running.id,{type:'pause'},now+1000),/Storage full/);
  assert.deepEqual((await tab.loadPlanningState()).focus,running);
  area.set=set;
  const paused=await tab.updateFocus(running.id,{type:'pause'},now+2000);
  assert.equal(paused.remainingMs,58000);
});

test('finish alerts require an explicit opt-in and persist through pause and resume only for that session',async()=>{
  const area=memoryStorage(), tab=store(area);
  const running=await tab.updateFocus(null,{...start,notify:true},now);
  assert.equal(running.notify,true);
  assert.equal(validFocus(running),true);
  for(const invalid of [{...running,notify:'yes'},{...running,notify:false},{...running,taskName:'Private'},{...running,remainingMs:55}]){
    assert.equal(validFocus(invalid),false);
  }
  const paused=await tab.updateFocus(running.id,{type:'pause'},now+1000);
  assert.equal(paused.notify,true);
  const resumed=await tab.updateFocus(paused.id,{type:'resume'},now+5000);
  assert.equal(resumed.notify,true);
  await tab.updateFocus(resumed.id,{type:'end'},now+6000);
  const silent=await tab.updateFocus(null,{...start,notify:'yes'},now+7000);
  assert.equal(Object.hasOwn(silent,'notify'),false);
});
