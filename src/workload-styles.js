export const workloadStyles = `
  .workload-view, .content:has(.workload-view) .month-nav {
    max-width: 1140px;
    margin-inline: auto;
  }
  .workload-view .workload-header h2 { font-size: 19px; font-weight: 620; letter-spacing: -.02em; }
  .workload-view > .summary-cards {
    display: grid;
    grid-template-columns: repeat(4,minmax(0,1fr));
    border: 1px solid var(--cp-border); border-radius: var(--cp-radius-lg);
    background: var(--cp-surface);
    gap: 0; padding: 18px 8px;
    box-shadow: var(--cp-shadow-sm);
  }
  .workload-view .summary-card {
    border: none;
    background: transparent;
    border-radius: 0;
    padding: 0 clamp(12px,2vw,26px);
    gap: 5px;
  }
  .workload-view .summary-card + .summary-card { border-left: 1px solid var(--cp-border); }
  .workload-view .summary-card strong { font-weight: 635; font-size: clamp(20px,2vw,26px); letter-spacing: -.035em; }
  .workload-view .summary-card .hint { margin: 0; font-size: 13px; }
  .workload-view .summary-card.has-overdue strong { color: var(--cp-error-message); }
  .workload-view .workload-meta-row { margin-bottom: 10px; }
  .workload-meta-row > .hint { color: var(--cp-text); font-size: 13px; font-weight: 570; margin: 0; }
  .workload-meta-row .help-disclosure { margin-top: 0; }
  .workload-layout { display: grid; grid-template-columns: minmax(0,1.85fr) minmax(282px,1fr); gap: 16px; align-items: start; }
  .workload-layout > * { min-width: 0; }
  .workload-layout .line-chart, .course-load, .workload-tasks .day-list {
    background: var(--cp-surface); margin: 0; border: 1px solid var(--cp-border);
    border-radius: var(--cp-radius-lg); box-shadow: var(--cp-shadow-sm);
  }
  .workload-tasks { grid-column: 1 / -1; }
  .workload-tasks .day-list { padding: 18px 22px 10px; }
  .workload-tasks .day-list h2 { margin-bottom: 6px; font-size: 17px; }
  .course-load { padding: 14px 12px; min-height: 100%; }
  .course-header, .course-row { gap: 10px; align-items: center; }
  .course-header { display: flex; justify-content: space-between; margin: 0 8px 8px; min-height: 32px; }
  .course-header h3 { font-size: 17px; font-weight: 620; margin: 0; letter-spacing: -.02em; }
  .course-header button { color: var(--cp-accent-text); }
  .course-header button[hidden] { display: none; }
  .course-list { display: grid; gap: 4px; max-height: 260px; overflow-y: auto; }
  .course-list > p { margin-left: 8px; }
  .course-row {
    width: 100%; display: grid; grid-template-columns: minmax(0,1fr) auto;
    padding: 13px 10px; text-align: left; font-size: 13px; font-weight: 520;
    background: none; color: var(--cp-text);
    border-radius: var(--cp-radius); border: 1px solid transparent;
  }
  .course-row span { overflow-wrap: anywhere; }
  .course-row strong { font-weight: 620; }
  .course-row:hover { background: var(--cp-hover); }
  .course-row:focus-visible { outline-offset: -3px; }
  .course-row[aria-pressed="true"] { border-color: var(--cp-accent); background: var(--cp-accent-soft); }
  .course-track { grid-column: 1 / -1; display: block; height: 8px; background: var(--cp-border); border-radius: 8px; }
  .course-track i { display: block; height: 100%; border-radius: inherit; }
  @media (max-width: 820px) {
    .workload-layout { grid-template-columns: minmax(0,1fr); gap: 12px; }
    .workload-tasks { grid-row: 2; }
    .course-list { max-height: none; }
    .workload-view .summary-card .hint { font-size: 12px; }
    .workload-view .workload-header h2 { font-size: 16px; }
  }
  @media (max-width: 610px) {
    .workload-view > .summary-cards { grid-template-columns: repeat(2,minmax(0,1fr)); gap: 12px 0; padding: 12px 4px; }
    .workload-view .summary-card:nth-child(3) { border-left: none; }
    .workload-view .summary-card { gap: 1px; }
    .workload-view .summary-card strong { font-size: 18px; }
    .workload-view .workload-meta-row { gap: 4px; }
    .workload-tasks .day-list { padding: 14px 16px 6px; }
  }
`;
