export const weekStyles = `
  .daily-plan { min-width: 0; }

  .week-toolbar {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
    margin-bottom: 8px;
  }

  .week-toolbar h3 { margin: 0 auto 0 0; }
  .week-toolbar .control { min-height: 28px; padding: 0 9px; font-size: 12px; }
  .week-range { font-size: 12px; font-weight: 550; color: var(--cp-muted); font-variant-numeric: tabular-nums; margin-left: 4px; }
  .week-instructions { margin: 0 0 8px; }

  .week-scroll {
    height: clamp(440px, 64vh, 720px);
    overflow: auto;
    overscroll-behavior: contain;
    border: 1px solid var(--cp-border);
    border-radius: var(--cp-radius);
    background: var(--cp-surface);
    scrollbar-gutter: stable;
  }

  .week-grid {
    display: grid;
    grid-template-columns: 50px repeat(var(--visible-days,7), minmax(108px, 1fr));
    min-width: calc(50px + var(--visible-days,7) * 108px);
  }

  .week-corner,
  .week-day-header {
    position: sticky;
    top: 0;
    height: 54px;
    background: var(--cp-surface);
    z-index: 5;
    border-bottom: 1px solid var(--cp-border);
    padding: 8px 6px;
  }

  .week-corner {
    left: 0;
    z-index: 7;
    display: flex;
    align-items: flex-end;
    justify-content: flex-end;
    padding-right: 8px;
    font-size: 10.5px;
    color: var(--cp-muted);
  }

  .week-day-header {
    text-align: center;
    border-left: 1px solid var(--cp-border-subtle);
  }

  .week-day-header strong {
    display: block;
    font-size: 12px;
    font-weight: 600;
    color: var(--cp-text);
  }

  .week-day-header .hint {
    display: block;
    font-size: 10.5px;
    margin-top: 3px;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }

  .week-day-header.is-today {
    background: var(--cp-accent-soft);
  }

  .week-day-header.is-today strong { color: var(--cp-accent-text); }

  .week-time-axis {
    position: sticky;
    left: 0;
    z-index: 4;
    background: var(--cp-surface);
    height: 2304px;
  }

  .week-hour {
    height: 96px;
    padding: 3px 7px 0 0;
    font-size: 10.5px;
    color: var(--cp-muted);
    text-align: right;
    border-top: 1px solid var(--cp-border-subtle);
    font-variant-numeric: tabular-nums;
  }

  .week-day-lane {
    position: relative;
    height: 2304px;
    border-left: 1px solid var(--cp-border-subtle);
    background: repeating-linear-gradient(to bottom, var(--cp-border-subtle) 0 1px, transparent 1px 96px);
  }

  .week-day-lane.is-today {
    background-color: color-mix(in srgb, var(--cp-accent-soft) 45%, transparent);
  }

  .outside-plan {
    opacity: .6;
    background-color: var(--cp-bg);
  }

  .week-drop-slot {
    position: absolute;
    height: 24px;
    left: 0;
    right: 0;
    transition: background-color .1s var(--cp-ease);
  }

  .week-drop-slot:hover { background: var(--cp-accent-soft); }

  .week-drop-marker {
    position: absolute;
    left: 0;
    right: 0;
    height: 2px;
    background: var(--cp-accent);
    z-index: 8;
    pointer-events: none;
    font-size: 10px;
    font-weight: 600;
    color: var(--cp-accent-text);
    text-align: right;
    padding-right: 4px;
  }

  .week-block {
    position: absolute;
    z-index: 2;
    padding: 4px 7px;
    border: 1px solid var(--cp-accent-border);
    border-radius: var(--cp-radius-sm);
    background: var(--cp-assignment-bg);
    color: var(--cp-assignment-text);
    min-width: 0;
    transition: box-shadow .14s var(--cp-ease), border-color .14s var(--cp-ease);
  }

  .week-block:hover {
    border-color: var(--cp-accent);
    box-shadow: var(--cp-shadow-sm);
  }

  .week-block[draggable="true"] { cursor: grab; }
  .week-block[draggable="true"]:active { cursor: grabbing; }
  .week-block.locked { border-style: dashed; }
  .week-block.urgency-yellow { border-color: var(--cp-warning-border); }
  .week-block.urgency-red { border-color: var(--cp-error-border); }

  .week-block.fixed-block {
    background: var(--cp-raised);
    border-color: var(--cp-border);
    color: var(--cp-text);
  }

  .week-block.recorded-block {
    background: var(--cp-success-bg); color: var(--cp-success-text); border-color: var(--cp-success-text);
  }
  .week-block.recorded-block .week-block-title { padding-right: 0; }
  .week-block.completed {
    text-decoration: none;
    background: var(--cp-completed-bg);
    border-color: var(--cp-completed-border);
    color: var(--cp-completed-text);
  }

  .week-block-title,
  .week-block .task-title {
    display: block;
    width: 100%;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    font-size: 11.5px;
    font-weight: 600;
    line-height: 15px;
    padding: 0 18px 0 0;
    text-align: left;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    cursor: pointer;
  }

  .week-block-time {
    display: block;
    font-size: 10px;
    line-height: 13px;
    opacity: .88;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    pointer-events: none;
    font-variant-numeric: tabular-nums;
  }

  .week-block.completed .week-block-title {
    padding-right: 32px;
    text-decoration: line-through;
  }

  .week-block.completed .week-block-time {
    color: var(--cp-completed-text);
    text-decoration: none;
  }

  .week-block-completed {
    position: absolute;
    right: 22px;
    top: 3px;
    font-size: 11px;
    font-weight: 700;
    line-height: 15px;
    pointer-events: none;
  }

  .fixed-block .week-block-completed { right: 6px; }

  .week-block-actions { position: absolute; right: 3px; top: 2px; }
  .week-block-actions > summary {
    list-style: none;
    cursor: pointer;
    font-size: 14px;
    line-height: 16px;
    padding: 0 3px;
    border-radius: 4px;
    color: inherit;
    opacity: .75;
  }
  .week-block-actions > summary::-webkit-details-marker { display: none; }
  .week-block-actions > summary:hover { opacity: 1; background: var(--cp-hover); }
  .week-block:has(.week-block-actions[open]) { z-index: 12; }

  .week-block-menu {
    position: absolute;
    right: 0;
    top: 20px;
    width: 210px;
    display: flex;
    flex-direction: column;
    gap: 3px;
    background: var(--cp-surface);
    color: var(--cp-text);
    border: 1px solid var(--cp-border);
    border-radius: var(--cp-radius);
    padding: 8px;
    box-shadow: var(--cp-shadow-md);
  }

  .week-block-menu .task-title {
    white-space: normal;
    overflow-wrap: anywhere;
    padding: 2px 4px;
    font-size: 12.5px;
    color: var(--cp-text);
  }

  .week-block-menu .hint { padding: 0 4px 4px; font-size: 11.5px; }
  .week-block-menu .text-button { width: 100%; justify-content: flex-start; min-height: 28px; padding: 0 6px; font-size: 12px; }
  @media (max-width: 800px) {
    .week-scroll { height: 500px; }
    .week-range { width: 100%; margin-left: 0; }
  }
  .week-modes { margin-right: auto; }
  .week-toolbar h3 { margin-right: 6px; font-size: 16px; }
  .week-toolbar .week-modes .control { min-height: 25px; }
  .week-grid .week-day-header[hidden], .week-grid .week-day-lane[hidden] { display: none; }
  .week-grid .week-day-header { display: grid; align-content: center; gap: 3px; }
  .week-grid .week-day-header .hint { margin: 0; }
  .week-grid .week-day-header strong { font-size: 13px; }
  .week-grid .week-block-title { font-size: 12px; }
  .week-block-title .block-lock { width: 13px; height: 13px; vertical-align: -2px; margin-right: 4px; }
  .week-block-time { font-size: 11px; font-variant-numeric: tabular-nums; }
  .week-block:not(.fixed-block) { border-left: 3px solid var(--cp-accent); }
  .week-block.fixed-block:not(.completed) {
    background: var(--cp-success-bg); color: var(--cp-success-text);
    border: 1px solid transparent;
    border-left: 3px solid var(--cp-chart-2);
  }
  .week-block.fixed-block:not(.completed) .week-block-time { color: inherit; }
  .week-block-menu .task-title { text-align: left; }
  .week-agenda { display: grid; gap: 12px; }
  .week-agenda .week-day-lane {
    height: auto;
    padding: 10px 13px;
    border-radius: var(--cp-radius);
    border: 1px solid var(--cp-border);
    background: var(--cp-surface);
    display: grid;
    gap: 7px;
  }
  .week-agenda .week-day-lane.is-today { border-color: var(--cp-accent-border); }
  .week-agenda .week-day-header {
    position: static;
    background: none;
    height: auto;
    padding: 3px 0;
    border: 0;
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 5px;
    z-index: auto;
  }
  .week-agenda .week-day-header strong { font-size: 14px; }
  .week-agenda .week-day-header .hint { margin: 0; font-size: 12px; }
  .week-agenda .week-day-lane > .hint { margin: 0; }
  .week-agenda .week-block { position: relative; display: grid; gap: 4px; padding: 10px 12px; }
  .week-agenda .week-block-title { font-size: 14px; line-height: 1.4; white-space: normal; overflow-wrap: anywhere; padding-right: 44px; }
  .week-agenda .week-block-time { font-size: 12px; line-height: 1.3; }
  .week-agenda .week-block-actions > summary { display: grid; place-items: center; height: 34px; width: 34px; font-size: 19px; }
  .week-agenda .week-block-completed { right: 38px; top: 11px; }
  .week-agenda .week-block-menu { top: 32px; }
  .week-agenda .week-block-menu .text-button { min-height: 36px; }
  .week-agenda .week-block-menu .task-title { font-size: 13px; }
  .plan-columns:has(.pool-drawer) { grid-template-columns: minmax(0,1fr); gap: 12px; }
  .pool-drawer { background: var(--cp-surface); border: 1px solid var(--cp-border); border-radius: var(--cp-radius); }
  .pool-drawer summary { padding: 9px 14px; color: var(--cp-accent-text); cursor: pointer; font-weight: 560; }
  .pool-drawer .task-pool { height: auto; max-height: min(42vh, 390px); padding: 0 12px; border: none; }
  .pool-drawer .task-pool > h3 { display: none; }
  @media (max-width: 800px) {
    .week-toolbar h3 { display: none; }
    .daily-plan { min-width: 0; }
    .week-range { margin-top: 2px; }
    .plan-subbar { gap: 5px; }
    .plan-meta { gap: 5px 10px; }
    .week-modes .control { padding: 0 9px; }
  }
  @media (max-width: 380px) {
    .week-toolbar { gap: 4px; }
    .week-toolbar .control { padding: 0 6px; }
  }
`;
