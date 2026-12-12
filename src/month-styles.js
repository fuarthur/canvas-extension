export const monthStyles = `
  .calendar-board {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(262px, 24%);
    gap: 18px;
    align-items: start;
  }
  .calendar-grid, .month-upcoming, .month-rail .day-list {
    border-radius: var(--cp-radius-lg);
    border: 1px solid var(--cp-border);
    background: var(--cp-surface);
    overflow: hidden;
    box-shadow: var(--cp-shadow-sm);
  }
  .month-options, .calendar-legend, .calendar-legend span, .month-jump {
    display: flex;
    align-items: center;
  }
  .month-options { justify-content: space-between; flex-wrap: wrap; padding: 14px 16px; gap: 10px; }
  .calendar-legend { gap: 16px; font-size: 12px; color: var(--cp-muted); }
  .calendar-legend span { gap: 7px; }
  .calendar-legend span::before {
    content: ''; height: 9px; width: 9px; border-radius: 3px;
    background: var(--cp-accent);
  }
  .calendar-legend .study-legend::before { display: none; }
  .calendar-legend .study-legend svg, .calendar-day .study-marker, .month-study h3 svg {
    width: 14px; height: 14px; color: var(--cp-chart-3);
  }
  .calendar-day .study-marker.needs-review { color: var(--cp-error-message); }
  .month-study .notice { overflow-wrap: anywhere; }
  .calendar-day .study-marker { position: absolute; top: 12px; left: 37px; }
  .calendar-legend .event::before { background: var(--cp-chart-2); }
  .weekday-row, .days, .bars {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
  }
  .weekday-row {
    background: var(--cp-raised);
    color: var(--cp-muted);
    padding: 8px 0;
    border-top: 1px solid var(--cp-border-subtle);
    font-size: 12px;
    font-weight: 570;
  }
  .weekday-row span { padding: 0 13px; }
  .week {
    display: grid;
    border-top: 1px solid var(--cp-border);
    min-height: clamp(92px, 12vh, 152px);
  }
  .days, .bars { grid-area: 1 / 1; }
  .day { min-width: 0; border-left: 1px solid var(--cp-border); color: var(--cp-text); }
  .day:first-child { border-left: 0; }
  .day.outside { color: var(--cp-muted); background: var(--cp-bg); }
  .day.selected .calendar-day { background: color-mix(in srgb, var(--cp-accent-soft) 70%, var(--cp-surface)); box-shadow: inset 0 0 0 2px var(--cp-accent); }
  .calendar-day {
    position: relative; width: 100%; height: 100%; background: none; color: inherit; border: 0; padding: 6px 8px;
    display: flex; justify-content: space-between; align-items: start;
    font-weight: 550; font-size: 13px; font-variant-numeric: tabular-nums;
  }
  .calendar-day:hover { background: var(--cp-hover); }
  .calendar-day:focus-visible { outline-offset: -3px; }
  .day-number { display: grid; place-items: center; width: 25px; height: 25px; border-radius: 50%; }
  .day.today .day-number { color: var(--cp-on-accent); background: var(--cp-accent); font-weight: 650; }
  .pressure-badge {
    margin-top: 2px; min-width: 20px; line-height: 20px; border-radius: 6px; padding: 0 4px;
    font-size: 11px; font-weight: 660;
  }
  .pressure-badge.green { background: var(--cp-success-bg); color: var(--cp-success-text); }
  .pressure-badge.yellow { background: var(--cp-warning-bg); color: var(--cp-warning-text); }
  .pressure-badge.red { background: var(--cp-error-bg); color: var(--cp-error-text); }
  .bars { z-index: 1; align-content: start; gap: 4px 0; padding: 36px 0 6px; pointer-events: none; }
  .bar {
    display: flex; align-items: center; overflow: hidden; gap: 8px; pointer-events: auto;
    font-size: 12px; font-weight: 560; line-height: 1.35; text-align: left;
    padding: 5px 7px; margin: 0 5px; min-width: 0;
    border: 0; border-left: 3px solid var(--cp-accent); border-radius: 5px;
    background: var(--cp-accent-soft); color: var(--cp-accent-text);
  }
  .bar.event { border-color: var(--cp-chart-2); color: var(--cp-success-text); background: var(--cp-success-bg); }
  .bar.completed {
    border-color: var(--cp-input-border);
    color: var(--cp-muted);
    background: var(--cp-raised);
    text-decoration: line-through;
  }
  .bar.highlighted { box-shadow: 0 0 0 1.5px currentColor; }
  .context-tag { display: none; font-size: 10px; font-weight: 650; }
  .bar.spans-days .context-tag { display: inline; flex-shrink: 0; }
  .bar-title { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .more {
    pointer-events:auto; grid-column: 1 / -1; justify-self: start;
    min-height: 24px; margin: 0 3px; padding: 0 7px;
    color: var(--cp-accent-text); background: none; border-color: transparent; font-size: 12px;
  }
  .month-rail { display: grid; gap: 15px; min-width: 0; }
  .month-study { padding: 0 0 6px; }
  .month-study h3 { display: flex; gap: 6px; align-items: center; }
  .month-study .hint { margin: 0 0 8px; font-size: 12px; overflow-wrap: anywhere; }
  .month-study-block {
    display: flex; align-items: center; justify-content: space-between; gap: 8px; text-align: left;
    background: color-mix(in srgb,var(--cp-chart-3) 9%,var(--cp-surface)); color: var(--cp-text);
    border: 0; border-left: 3px solid var(--cp-chart-3); padding: 10px 12px; width: 100%;
    margin: 6px 0; border-radius: 4px var(--cp-radius-sm) var(--cp-radius-sm) 4px; font-size: 13px;
  }
  .month-study-block:hover { background: color-mix(in srgb,var(--cp-chart-3) 17%,var(--cp-surface)); }
  .month-study-block strong { display: block; font-weight: 590; overflow-wrap: anywhere; }
  .month-study-block span { display: block; font-size: 12px; font-variant-numeric: tabular-nums; color: var(--cp-warning-text); }
  .month-study-block .ui-icon { width: 14px; height: 14px; }
  .month-rail .day-list { margin: 0; padding: 18px; }
  .month-rail .day-list h2, .month-upcoming h3 { font-size: 17px; letter-spacing: -.02em; font-weight: 640; margin: 0 0 10px; }
  .month-rail .day-list > .task-title { display: block; width: 100%; padding: 6px 0; }
  .month-subtitle { margin: 13px 0 2px; color: var(--cp-muted); font-size: 12px; font-weight: 600; }
  .month-upcoming { padding: 17px 8px 6px; }
  .month-upcoming h3 { padding: 0 10px; }
  .month-jump {
    width: 100%; padding: 10px; gap: 8px;
    background: none; color: var(--cp-text); text-align: left;
    border: none; border-top: 1px solid var(--cp-border-subtle);
  }
  .month-jump:hover { background: var(--cp-hover); }
  .month-jump .ui-icon { width: 14px; color: var(--cp-muted); }
  .month-jump-copy { display: grid; margin-right: auto; gap: 2px; }
  .month-jump-copy strong { font-size: 13px; font-weight: 600; }
  .month-effort { font-weight: 590; font-size: 13px; font-variant-numeric: tabular-nums; }
  .day-list .day-tasks { display: grid; min-width: 0; flex: 1; gap: 3px; }
  .day-list .task-row { flex-wrap: nowrap; padding: 12px 0; }
  .day-list .task-row .hint { margin: 0; font-size: 12px; overflow-wrap: anywhere; }
  .day-tasks .task-title { width: fit-content; max-width: 100%; overflow-wrap: anywhere; font-weight: 600; }
  .day-list .task-row .day-complete {
    width: 31px; min-height: 31px; border-radius: 50%; color: var(--cp-muted); padding: 0; flex-shrink: 0;
  }
  .day-list .task-row .day-complete:hover { color: var(--cp-success-text); background: var(--cp-success-bg); }
  .month-nav .today-summary { margin: 0 0 0 auto; }
  @media (max-width: 1020px) {
    .calendar-board { grid-template-columns: minmax(0, 1fr); gap: 12px; }
    .month-rail { grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: start; }
    .week { min-height: 86px; }
  }
  @media (max-width: 700px) {
    .calendar-legend, .bars { display: none; }
    .month-nav { flex-wrap: wrap; }
    .month-nav .today-summary { width: 100%; margin: 4px 0 0; }
    .month-rail { grid-template-columns: minmax(0, 1fr); }
    .calendar-board .month-options { padding: 8px 10px; }
    .month-options .segmented-group { width: 100%; }
    .month-options .segmented-group .control { flex: 1; }
    .weekday-row { padding: 5px 0; }
    .weekday-row span { padding: 0; text-align: center; font-size: 11px; }
    .week { min-height: 53px; }
    .calendar-day {
      flex-direction: column; justify-content: start; align-items: center;
      padding: 4px 1px; font-size: 13px;
    }
    .calendar-day .study-marker {
      width: 9px; height: 9px; stroke-width: 2.8px; left: auto; top: 7px; right: 2px;
    }
    .pressure-badge { margin: 1px 0 0; line-height: 16px; font-size: 10px; min-width: 19px; }
    .month-rail .day-list { padding: 14px 16px 10px; }
  }
`;
