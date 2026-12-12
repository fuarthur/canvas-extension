export async function simulateCanvas(context, assignments, events = []) {
  const external = [];
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.protocol === 'chrome-extension:') {
      await route.continue();
      return;
    }
    if (url.origin !== 'https://canvas.illinois.edu' || route.request().method() !== 'GET') {
      external.push(url.origin);
      await route.abort();
      return;
    }
    let value;
    if (url.pathname === '/api/v1/users/self/profile') value = {id: 900002, time_zone: 'America/Chicago'};
    else if (url.pathname === '/api/v1/courses') value = [{id: 101, name: 'SIMULATED 101'}];
    else if (url.pathname === '/api/v1/users/self/groups') value = [];
    else if (url.pathname === '/api/v1/account_calendars') value = {account_calendars: []};
    else if (url.pathname === '/api/v1/calendar_events')
      value = url.searchParams.get('type') === 'assignment' ? assignments : events;
    else if (url.pathname === '/calendar') {
      await route.fulfill({
        contentType: 'text/html',
        body: '<!doctype html><html lang="en"><title>Simulated Canvas</title><body><main><h1>Simulated Canvas calendar</h1><div class="calendar_view_buttons" role="tablist" aria-label="Calendar views"><button role="tab">Month</button></div></main></body></html>'
      });
      return;
    } else {
      external.push(url.pathname);
      await route.abort();
      return;
    }
    await route.fulfill({contentType: 'application/json', body: JSON.stringify(value)});
  });
  return external;
}
