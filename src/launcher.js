const openCalendar = 'https://canvas.illinois.edu/calendar?canvas_planner=open';

export async function launchPlanner(tabs, tab) {
  if (Number.isInteger(tab?.id)) {
    try {
      await tabs.sendMessage(tab.id, {type:'PLANNER_TOGGLE'});
      return;
    } catch {
      // A page without the calendar content script has no receiver.
    }
  }
  await tabs.create({url:openCalendar});
}

export function consumePlannerLink(win) {
  const url = new URL(win.location.href);
  if (url.searchParams.get('canvas_planner') !== 'open') return false;
  url.searchParams.delete('canvas_planner');
  win.history.replaceState(win.history.state, '', url.href);
  return true;
}
