import {validInstant} from './dates.js';

export const blockMinutes = (block) => (Date.parse(block.endAt) - Date.parse(block.startAt)) / 60000;
export const hasValidLog = (block) =>
  validInstant(block.loggedAt) &&
  validInstant(block.endAt) &&
  Date.parse(block.loggedAt) >= Date.parse(block.endAt);
export function loggedOverlap(blocks) {
  const inOrder = blocks
    .filter((block) => block.loggedAt)
    .sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt));
  return inOrder.find(
    (block, index) => index > 0 && Date.parse(block.startAt) < Date.parse(inOrder[index - 1].endAt)
  );
}
export const keepInPlace = (block) => Boolean(block.locked || block.loggedAt);
export const occupiesTime = (block, tasks) => Boolean(block.loggedAt) || !tasks[block.itemKey]?.completed;

export function elapsedBlocks(plan, tasks, now) {
  const current = Date.parse(now);
  const available = [];
  const recorded = [];
  let minutes = 0;
  for (const block of plan.segments) {
    const task = tasks[block.itemKey];
    if (task?.type !== 'assignment') continue;
    if (hasValidLog(block)) {
      recorded.push(block);
      minutes += blockMinutes(block);
    } else if (!task.completed && Date.parse(block.endAt) <= current) {
      available.push(block);
    }
  }
  const latestFirst = (a, b) => Date.parse(b.endAt) - Date.parse(a.endAt);
  return {available: available.sort(latestFirst), recorded: recorded.sort(latestFirst), minutes};
}
