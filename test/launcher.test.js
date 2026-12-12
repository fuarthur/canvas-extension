import assert from 'node:assert/strict';
import test from 'node:test';
import {JSDOM} from 'jsdom';
import {launchPlanner, consumePlannerLink} from '../src/launcher.js';

test('the toolbar toggles an existing planner and leaves the current tab intact', async () => {
  const calls = [];
  await launchPlanner({sendMessage: async (id,message) => calls.push([id,message])}, {id:8});
  assert.deepEqual(calls,[[8,{type:'PLANNER_TOGGLE'}]]);
});

test('when the page has no planner, only the Illinois calendar is opened without copying the current URL', async () => {
  const tabs = [];
  const api = {sendMessage:async () => {throw new Error('No receiver');},create:async options => tabs.push(options)};
  await launchPlanner(api,{id:8,url:'https://example.org/?something=private'});
  assert.deepEqual(tabs,[{url:'https://canvas.illinois.edu/calendar?canvas_planner=open'}]);
  await launchPlanner(api,{});
  assert.equal(tabs.length,2);
});

test('the opening link is single-use and preserves Canvas parameters, hash and page state', () => {
  const dom = new JSDOM('<main/>',{url:'https://canvas.illinois.edu/calendar?term=123&canvas_planner=open#view_name=month'});
  const {window} = dom;
  window.history.replaceState({view:3},'');
  assert.equal(consumePlannerLink(window),true);
  assert.equal(window.location.href,'https://canvas.illinois.edu/calendar?term=123#view_name=month');
  assert.deepEqual(window.history.state,{view:3});
  assert.equal(consumePlannerLink(window),false);
  dom.window.close();
});
