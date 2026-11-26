import {interfaceStyles} from './interface-styles.js';

export const styles = `
${interfaceStyles}

  /* =========================================================
   * 1. Calendar Month View
   * ========================================================= */
  .today-summary {
    display: flex;
    align-items: center;
    gap: 10px;
    margin: 0 0 12px;
    font-size: 12.5px;
    color: var(--cp-muted);
    font-variant-numeric: tabular-nums;
  }

  .overdue-shortcut {
    min-height: 24px;
    padding: 0 8px;
    border: 0;
    border-radius: 999px;
    background: var(--cp-error-bg);
    color: var(--cp-error-text);
    font-size: 11.5px;
    font-weight: 600;
  }

  .overdue-shortcut:hover { filter: brightness(.96); }

  .calendar-board { overflow-x: auto; }

  .weekday-row {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    margin: 0 0 6px;
    color: var(--cp-muted);
    font-size: 11.5px;
    font-weight: 550;
  }

  .weekday-row span { padding: 0 10px; }

  .month {
    border: 1px solid var(--cp-border);
    border-radius: var(--cp-radius);
    overflow: hidden;
    background: var(--cp-surface);
  }

  .week { border-top: 1px solid var(--cp-border); min-height: 110px; }
  .week:first-child { border-top: 0; }

  .days { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); }

  .day {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 4px;
    min-height: 36px;
    padding: 6px 10px 4px;
    border-left: 1px solid var(--cp-border-subtle);
    color: var(--cp-text);
    font-size: 12.5px;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
  }

  .day:first-child { border-left: 0; }
  .day.outside { color: var(--cp-muted); background: var(--cp-bg); }
  .day.today { color: var(--cp-accent-text); }

  .day-number { line-height: 1; }

  .day.today .day-number {
    display: inline-grid;
    place-items: center;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    background: var(--cp-accent);
    color: var(--cp-on-accent);
    font-weight: 600;
  }

  .pressure-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 20px;
    min-height: 20px;
    padding: 0 6px;
    border: 0;
    border-radius: 999px;
    font-size: 10.5px;
    font-weight: 600;
    line-height: 1;
    white-space: nowrap;
    cursor: pointer;
    font-variant-numeric: tabular-nums;
  }

  .pressure-badge.empty { background: transparent; color: var(--cp-muted); }
  .pressure-badge.green { background: var(--cp-raised); color: var(--cp-muted); }
  .pressure-badge.yellow { background: var(--cp-warning-bg); color: var(--cp-warning-text); }
  .pressure-badge.red { background: var(--cp-error-bg); color: var(--cp-error-text); }
  .pressure-badge:hover { outline: 1px solid currentColor; outline-offset: 1px; }

  .bars {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    grid-auto-rows: 24px;
    gap: 3px 0;
    padding: 2px 4px 8px;
    min-height: 64px;
  }

  .bar {
    display: flex;
    align-items: center;
    gap: 5px;
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
    text-align: left;
    margin: 0 2px;
    padding: 0 7px;
    border: 1px solid var(--cp-accent-border);
    border-radius: var(--cp-radius-xs);
    background: var(--cp-accent-soft);
    color: var(--cp-accent-text);
    font-size: 11.5px;
    font-weight: 500;
    transition: background-color .12s var(--cp-ease), border-color .12s var(--cp-ease);
  }

  .context-tag {
    flex: none;
    max-width: 38%;
    overflow: hidden;
    text-overflow: ellipsis;
    font-size: 10px;
    font-weight: 550;
    opacity: .86;
  }

  .bar.completed .context-tag { opacity: 1; }

  .bar-title { min-width: 0; overflow: hidden; text-overflow: ellipsis; }

  .bar:hover,
  .bar:focus-visible,
  .bar.highlighted {
    outline: 1.5px solid var(--cp-accent);
    outline-offset: 0;
  }

  .bar.assignment:not(.completed) {
    background: var(--cp-assignment-subtle-bg);
    border-color: var(--cp-border);
    color: var(--cp-assignment-subtle-text);
  }

  .bar.completed,
  .bar.assignment.completed {
    background: var(--cp-completed-bg);
    border-color: var(--cp-completed-border);
    color: var(--cp-completed-text);
    text-decoration: line-through;
  }

  .more {
    grid-column: 1 / -1;
    justify-self: start;
    min-height: 24px;
    margin: 0 2px;
    padding: 0 7px;
    border-color: transparent;
    background: transparent;
    color: var(--cp-accent-text);
    font-size: 11.5px;
  }

  /* =========================================================
   * 2. Workload & Line Chart View
   * ========================================================= */
  .workload-view,
  .task-agenda {
    max-width: 1040px;
    margin: 0 auto;
  }

  .workload-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    margin-bottom: 16px;
  }

  .workload-header h2 { margin: 0; }

  .summary-cards {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
    margin: 14px 0;
  }

  .summary-card {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 14px 16px;
    background: var(--cp-surface);
    border: 1px solid var(--cp-border);
    border-radius: var(--cp-radius);
  }

  .summary-card strong {
    font-size: 20px;
    font-weight: 600;
    letter-spacing: -.02em;
    color: var(--cp-text);
    font-variant-numeric: tabular-nums;
  }

  .workload-view > .summary-cards {
    display: flex;
    flex-wrap: wrap;
    gap: 16px 36px;
    padding: 14px 18px;
    margin: 0 0 14px;
    background: var(--cp-surface);
    border: 1px solid var(--cp-border);
    border-radius: var(--cp-radius);
  }

  .workload-view > .summary-cards > .summary-card {
    border: 0;
    border-radius: 0;
    background: transparent;
    padding: 0;
    gap: 2px;
  }

  .workload-view > .summary-cards > .summary-card strong { font-size: 19px; }

  .workload-meta-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    margin-bottom: 10px;
  }

  .segmented-group {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    padding: 3px;
    background: var(--cp-raised);
    border: 1px solid var(--cp-border);
    border-radius: var(--cp-radius-sm);
  }

  .segmented-group .control {
    min-height: 28px;
    padding: 0 11px;
    border: 0;
    border-radius: var(--cp-radius-xs);
    background: transparent;
    color: var(--cp-muted);
    font-size: 12px;
  }

  .segmented-group .control:hover:not(:disabled) {
    color: var(--cp-text);
    background: transparent;
  }

  .segmented-group .control[aria-pressed="true"] {
    background: var(--cp-surface);
    color: var(--cp-text);
    font-weight: 600;
    box-shadow: var(--cp-shadow-sm);
  }

  .line-chart {
    background: var(--cp-surface);
    border: 1px solid var(--cp-border);
    border-radius: var(--cp-radius);
    padding: 16px 16px 12px;
    margin: 10px 0;
    color: var(--cp-text);
    --cp-muted: var(--cp-chart-label);
  }

  .line-chart svg { width: 100%; height: auto; display: block; }
  .line-chart circle { cursor: pointer; transition: r .12s var(--cp-ease); }
  .line-chart circle:hover { r: 5.5; }
  .line-chart circle:focus-visible { outline: 2px solid var(--cp-accent); }

  .chart-legend {
    display: flex;
    gap: 16px;
    flex-wrap: wrap;
    margin-top: 8px;
    font-size: 11.5px;
    color: var(--cp-muted);
  }

  .chart-legend span {
    display: inline-flex;
    align-items: center;
    padding-left: 8px;
    line-height: 1.2;
  }

  .chart-data { margin-top: 10px; font-size: 12px; }
  .chart-data > summary { cursor: pointer; color: var(--cp-muted); padding: 4px 0; width: fit-content; }
  .chart-data table { width: 100%; border-collapse: collapse; margin-top: 8px; font-variant-numeric: tabular-nums; }
  .chart-data th, .chart-data td { text-align: left; padding: 7px 8px; border-bottom: 1px solid var(--cp-border-subtle); }
  .chart-data th { color: var(--cp-muted); font-weight: 550; }

  .day-list {
    margin: 14px 0;
    padding: 14px 16px;
    border: 1px solid var(--cp-border);
    border-radius: var(--cp-radius);
    background: var(--cp-surface);
  }

  .day-list h2 { font-size: 15px; margin: 0 0 10px; }

  .task-row {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 9px 0;
    border-top: 1px solid var(--cp-border-subtle);
    flex-wrap: wrap;
  }

  .task-row:first-of-type { border-top: 0; }

  /* =========================================================
   * 3. Tasks Agenda View
   * ========================================================= */
  .task-topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    margin-bottom: 12px;
  }

  .task-presets {
    display: inline-flex;
    flex-wrap: nowrap;
    max-width: 100%;
    overflow-x: auto;
    scrollbar-width: none;
    gap: 2px;
    padding: 3px;
    margin-bottom: 12px;
    background: var(--cp-raised);
    border: 1px solid var(--cp-border);
    border-radius: var(--cp-radius-sm);
  }

  .task-presets::-webkit-scrollbar { display: none; }

  .task-presets .control {
    min-height: 28px;
    padding: 0 11px;
    border: 0;
    border-radius: var(--cp-radius-xs);
    background: transparent;
    color: var(--cp-muted);
    font-size: 12.5px;
    font-weight: 500;
  }

  .task-presets .control:hover:not(:disabled) {
    color: var(--cp-text);
    background: transparent;
  }

  .task-presets .control[aria-pressed="true"] {
    background: var(--cp-surface);
    color: var(--cp-text);
    font-weight: 600;
    box-shadow: var(--cp-shadow-sm);
  }

  .task-filters {
    display: grid;
    grid-template-columns: minmax(220px, 1.4fr) minmax(180px, 1fr) auto;
    gap: 8px 10px;
    align-items: end;
    margin-bottom: 10px;
  }

  .task-filters .field { font-size: 11.5px; }
  .task-filters .field input,
  .task-filters .field select { margin-top: 4px; }

  .task-more-filters { align-self: end; }
  .task-more-filters > summary {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    list-style: none;
    min-height: 34px;
    padding: 0 10px;
    border: 1px solid var(--cp-border);
    border-radius: var(--cp-radius-sm);
    background: var(--cp-surface);
    color: var(--cp-muted);
    font-size: 12.5px;
    font-weight: 500;
    cursor: pointer;
    white-space: nowrap;
  }

  .task-more-filters > summary::-webkit-details-marker { display: none; }
  .task-more-filters > summary:hover { background: var(--cp-hover); color: var(--cp-text); }
  .task-more-filters[open] {
    grid-column: 1 / -1;
    padding: 12px 14px;
    background: var(--cp-surface);
    border: 1px solid var(--cp-border);
    border-radius: var(--cp-radius);
  }
  .task-more-filters[open] > summary {
    border: 0;
    background: transparent;
    padding: 0 0 8px;
    min-height: auto;
    color: var(--cp-text);
    font-weight: 600;
  }

  .advanced-filter-fields {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 10px;
    padding-top: 10px;
    border-top: 1px solid var(--cp-border-subtle);
    align-items: end;
  }

  .active-task-filters {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
    margin: 4px 0 10px;
  }

  .active-task-filters:empty { display: none; }

  .filter-chip {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    min-height: 26px;
    padding: 0 9px;
    border: 1px solid var(--cp-border);
    border-radius: 999px;
    background: var(--cp-surface);
    color: var(--cp-text);
    font-size: 11.5px;
    font-weight: 500;
    cursor: pointer;
  }

  .filter-chip:hover {
    background: var(--cp-accent-soft);
    border-color: var(--cp-accent-border);
    color: var(--cp-accent-text);
  }

  .task-scope {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
    margin-top: 10px;
    padding-top: 10px;
    border-top: 1px solid var(--cp-border-subtle);
    color: var(--cp-muted);
    font-size: 12px;
  }

  .task-scope:empty { display: none; }
  .task-history { display: flex; align-items: center; gap: 8px; }
  .task-range { font-size: 12px; }
  .task-range summary { cursor: pointer; color: var(--cp-muted); }
  .task-range .field { display: inline-block; max-width: 190px; margin: 8px 10px 4px 0; }

  .task-list-tools {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 6px 4px;
    margin: 4px 0 6px;
    font-variant-numeric: tabular-nums;
  }

  .task-list-tools .field {
    display: inline-flex;
    flex-direction: row-reverse;
    align-items: center;
    gap: 9px;
    font-size: 12.5px;
    color: var(--cp-muted);
    cursor: pointer;
  }

  .task-bulk {
    position: sticky;
    top: 0;
    z-index: 5;
    padding: 10px 14px;
    margin: 6px 0 12px;
    background: var(--cp-surface);
    border: 1px solid var(--cp-accent-border);
    border-radius: var(--cp-radius);
    box-shadow: var(--cp-shadow-md);
  }

  .task-bulk-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
  }

  .task-bulk strong {
    font-size: 12.5px;
    font-weight: 600;
    color: var(--cp-accent-text);
    font-variant-numeric: tabular-nums;
  }

  .task-bulk .view-tools { align-items: flex-end; gap: 6px; }
  .task-bulk-editor { margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--cp-border-subtle); }
  .task-bulk .field { max-width: 190px; }

  .bulk-more-actions { position: relative; font-size: 12.5px; }
  .bulk-more-actions > summary {
    display: inline-flex;
    align-items: center;
    list-style: none;
    min-height: 32px;
    padding: 0 8px;
    border-radius: var(--cp-radius-sm);
    color: var(--cp-muted);
    cursor: pointer;
  }
  .bulk-more-actions > summary::-webkit-details-marker { display: none; }
  .bulk-more-actions > summary:hover { background: var(--cp-hover); color: var(--cp-text); }

  .task-group { margin: 4px 0 20px; }

  .task-group h3 {
    margin: 0;
    padding: 6px 4px 8px;
    border-bottom: 1px solid var(--cp-border);
    font-size: 12px;
    font-weight: 600;
    color: var(--cp-muted);
    letter-spacing: .01em;
  }

  .task-group.overdue-group h3 { color: var(--cp-error-on-bg); }

  .agenda-row {
    display: grid;
    grid-template-columns: 18px minmax(180px, 1fr) minmax(190px, .65fr) auto;
    align-items: center;
    gap: 14px;
    padding: 10px 8px;
    border-bottom: 1px solid var(--cp-border-subtle);
    border-radius: var(--cp-radius-xs);
    background: transparent;
    transition: background-color .12s var(--cp-ease);
  }

  .agenda-row:last-child { border-bottom: 0; }
  .agenda-row:hover { background: var(--cp-surface); }
  .agenda-row.selected { background: var(--cp-accent-soft); }
  .agenda-row input[type="checkbox"] { width: 16px; height: 16px; margin: 0; cursor: pointer; }

  .agenda-title { min-width: 0; overflow-wrap: anywhere; }
  .agenda-title .task-title { font-size: 13.5px; font-weight: 550; line-height: 1.4; }
  .agenda-title p { margin: 2px 0 0; font-size: 11.5px; }

  .agenda-meta {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
    min-width: 0;
    font-size: 12px;
    font-variant-numeric: tabular-nums;
  }

  .agenda-deadline { display: flex; gap: 5px; flex-wrap: wrap; color: var(--cp-text); }
  .agenda-deadline > span { color: var(--cp-muted); }
  .agenda-effort {
    display: inline-block;
    font-size: 11.5px;
    color: var(--cp-muted);
  }

  .agenda-status {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
  }

  .agenda-row.completed .task-title {
    text-decoration: line-through;
    color: var(--cp-muted);
  }

  .quick-complete {
    display: inline-grid;
    place-items: center;
    flex: none;
    width: 30px;
    height: 30px;
    border: 1px solid transparent;
    border-radius: 50%;
    background: transparent;
    color: var(--cp-muted);
    font-size: 14px;
    transition: background-color .14s var(--cp-ease), border-color .14s var(--cp-ease), color .14s var(--cp-ease);
  }

  .quick-complete:hover {
    background: var(--cp-accent-soft);
    border-color: var(--cp-accent-border);
    color: var(--cp-accent-text);
  }

  /* =========================================================
   * 4. Task Detail Inspector Drawer
   * ========================================================= */
  .detail {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    width: min(390px, 100%);
    z-index: 20;
    overflow: auto;
    overscroll-behavior: contain;
    background: var(--cp-surface);
    border-left: 1px solid var(--cp-border);
    box-shadow: -12px 0 36px rgba(15, 23, 42, .12);
    padding: 18px 20px 24px;
  }

  .detail-head {
    position: sticky;
    top: -18px;
    z-index: 2;
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    margin: -18px -20px 10px;
    padding: 16px 16px 12px 20px;
    background: var(--cp-surface);
    border-bottom: 1px solid var(--cp-border-subtle);
  }

  .detail h2 {
    margin: 0;
    font-size: 16px;
    font-weight: 600;
    line-height: 1.35;
    letter-spacing: -.015em;
    color: var(--cp-text);
  }

  .detail-context { margin: 0 0 12px; font-size: 12px; color: var(--cp-muted); }

  .detail dl {
    margin: 0 0 16px;
    padding: 12px 14px;
    display: grid;
    grid-template-columns: 76px 1fr;
    gap: 8px 10px;
    font-size: 12.5px;
    background: var(--cp-bg);
    border: 1px solid var(--cp-border-subtle);
    border-radius: var(--cp-radius-sm);
    font-variant-numeric: tabular-nums;
  }

  .detail dt { color: var(--cp-muted); }
  .detail dd { margin: 0; color: var(--cp-text); font-weight: 550; overflow-wrap: anywhere; }

  .detail-section {
    padding: 12px 0;
    border-top: 1px solid var(--cp-border-subtle);
  }

  .detail .view-tools { margin-top: 8px; }

  .detail .canvas-link {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    margin-top: 12px;
    padding: 8px 12px;
    border: 1px solid var(--cp-border);
    border-radius: var(--cp-radius-sm);
    background: var(--cp-bg);
    color: var(--cp-text);
    font-size: 12.5px;
    font-weight: 550;
    text-decoration: none;
    transition: background-color .14s var(--cp-ease), border-color .14s var(--cp-ease);
  }

  .detail .canvas-link:hover {
    background: var(--cp-hover);
    border-color: var(--cp-input-border);
  }

  .detail-planning-options {
    border-top: 1px solid var(--cp-border);
    margin-top: 16px;
    padding-top: 12px;
  }

  .detail-planning-options > summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    list-style: none;
    cursor: pointer;
    font-size: 13px;
    font-weight: 600;
    color: var(--cp-text);
    padding: 2px 0;
  }

  .detail-planning-options > summary::-webkit-details-marker { display: none; }
  .detail-planning-options > summary::after { content: '›'; font-size: 18px; line-height: 1; color: var(--cp-muted); transition: transform .15s var(--cp-ease); }
  .detail-planning-options[open] > summary::after { transform: rotate(90deg); }
  .detail-planning-options[open] > summary { margin-bottom: 12px; }
  .detail-planning-options .field { margin-bottom: 10px; }

  /* =========================================================
   * 5. Planner Workspace & Weekly Timeline
   * ========================================================= */
  .planner-workbench { display: flex; flex-direction: column; gap: 10px; }

  .plan-toolbar {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }

  .plan-toolbar [data-control-id="Generate balanced plan"] { margin-left: auto; }

  .plan-more-actions {
    position: relative;
    order: 5;
    font-size: 12.5px;
  }

  .plan-more-actions > summary {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    list-style: none;
    min-height: 32px;
    padding: 0 10px;
    border: 1px solid transparent;
    border-radius: var(--cp-radius-sm);
    color: var(--cp-muted);
    cursor: pointer;
    transition: background-color .14s var(--cp-ease), color .14s var(--cp-ease);
  }

  .plan-more-actions > summary::-webkit-details-marker { display: none; }
  .plan-more-actions > summary:hover,
  .plan-more-actions[open] > summary {
    background: var(--cp-hover);
    color: var(--cp-text);
  }

  .plan-more-menu {
    position: absolute;
    right: 0;
    top: calc(100% + 6px);
    z-index: 15;
    min-width: 156px;
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 6px;
    background: var(--cp-surface);
    border: 1px solid var(--cp-border);
    border-radius: var(--cp-radius);
    box-shadow: var(--cp-shadow-md);
  }

  .plan-more-menu button {
    width: 100%;
    justify-content: flex-start;
    border-color: transparent;
    background: transparent;
    padding: 0 10px;
    min-height: 32px;
  }

  .plan-more-menu button:hover:not(:disabled) {
    background: var(--cp-hover);
    border-color: transparent;
  }

  /* Unified compact meta + status strip */
  .plan-subbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px 16px;
    flex-wrap: wrap;
    padding: 4px 2px 10px;
    border-bottom: 1px solid var(--cp-border);
  }

  .plan-meta {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
    font-size: 12px;
    color: var(--cp-muted);
    font-variant-numeric: tabular-nums;
  }

  .plan-range { color: var(--cp-text); font-weight: 550; }

  .draft-notice {
    display: inline-flex;
    align-items: center;
    padding: 2px 8px;
    border-radius: 999px;
    background: var(--cp-warning-bg);
    color: var(--cp-warning-text);
    font-size: 11px;
    font-weight: 600;
  }

  .plan-status {
    display: flex;
    align-items: center;
    gap: 6px 12px;
    flex-wrap: wrap;
    font-size: 12px;
    font-variant-numeric: tabular-nums;
  }

  .plan-status strong { font-size: 12px; font-weight: 600; }
  .plan-status details { position: relative; }
  .plan-status summary {
    cursor: pointer;
    color: var(--cp-muted);
    font-size: 12px;
    padding: 2px 0;
  }
  .plan-status details[open] {
    flex-basis: 100%;
    margin-top: 6px;
    padding-top: 8px;
    border-top: 1px solid var(--cp-border-subtle);
  }

  .plan-stale-banner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    padding: 10px 14px;
    background: var(--cp-warning-bg);
    border: 1px solid var(--cp-warning-border);
    border-radius: var(--cp-radius);
  }

  .plan-stale-banner .notice {
    margin: 0;
    color: var(--cp-warning-text) !important;
  }

  .plan-configuration {
    border-bottom: 1px solid var(--cp-border);
    padding: 0 2px;
  }

  .plan-configuration > summary {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    list-style: none;
    cursor: pointer;
    padding: 6px 0 9px;
    font-size: 12.5px;
    font-weight: 550;
    color: var(--cp-muted);
    transition: color .14s var(--cp-ease);
  }

  .plan-configuration > summary:hover { color: var(--cp-text); }
  .plan-configuration > summary::-webkit-details-marker { display: none; }
  .plan-configuration > summary::after { content: '›'; font-size: 16px; line-height: 1; color: var(--cp-muted); transition: transform .15s var(--cp-ease); }
  .plan-configuration[open] {
    border: 1px solid var(--cp-border);
    border-radius: var(--cp-radius);
    background: var(--cp-surface);
    padding: 4px 16px 16px;
  }
  .plan-configuration[open] > summary {
    display: flex;
    color: var(--cp-text);
    padding: 9px 0;
    border-bottom: 1px solid var(--cp-border-subtle);
    margin-bottom: 12px;
  }
  .plan-configuration[open] > summary::after { margin-left: auto; transform: rotate(90deg); }

  .plan-config-grid {
    display: grid;
    grid-template-columns: minmax(180px, 1.4fr) repeat(3, minmax(120px, 1fr));
    gap: 10px;
    margin-bottom: 10px;
  }

  /* Compact, scannable Generated Plan Preview */
  .generated-preview {
    padding: 16px 18px;
    background: var(--cp-surface);
    border: 1px solid var(--cp-success-text);
    border-radius: var(--cp-radius);
    box-shadow: var(--cp-shadow-sm);
  }

  .generated-preview.is-partial {
    border-color: var(--cp-warning-border);
    background: var(--cp-surface);
  }

  .preview-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    margin-bottom: 12px;
  }

  .preview-title-wrap { min-width: 0; flex: 1 1 280px; }

  .generated-preview h3 {
    margin: 0 0 4px;
    font-size: 15px;
    font-weight: 600;
    color: var(--cp-success-message);
  }

  .generated-preview.is-partial h3 { color: var(--cp-warning-message); }

  .preview-actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }

  .preview-issues {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin: 10px 0 12px;
    padding: 10px 12px;
    background: var(--cp-warning-bg);
    border-radius: var(--cp-radius-sm);
  }

  .preview-issues p {
    margin: 0;
    font-size: 12px;
    line-height: 1.45;
    color: var(--cp-warning-text);
  }

  .preview-issues strong { font-weight: 600; }

  .generated-preview .preview-chart-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-top: 8px;
  }

  .generated-preview .preview-chart-bar .field {
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }

  .generated-preview .preview-chart-bar select {
    width: auto;
    margin-top: 0;
    min-height: 30px;
    padding: 3px 8px;
    font-size: 12px;
  }

  .generated-preview .line-chart {
    margin: 8px 0 0;
    padding: 10px 14px 8px;
    background: var(--cp-bg);
  }

  .generated-preview .line-chart svg {
    max-width: 780px;
  }

  .generated-preview .notice { color: var(--cp-error-message) !important; }

  /* Two-column planner workspace */
  .plan-columns {
    display: grid;
    grid-template-columns: minmax(250px, 290px) minmax(0, 1fr);
    gap: 16px;
    align-items: start;
  }

  .task-pool {
    height: clamp(460px, 68vh, 760px);
    overflow: auto;
    overscroll-behavior: contain;
    scrollbar-gutter: stable;
    padding-right: 12px;
    border-right: 1px solid var(--cp-border);
  }

  .task-pool h3,
  .daily-plan h3 {
    margin: 0 0 10px;
    font-size: 14px;
    font-weight: 600;
    letter-spacing: -.01em;
    color: var(--cp-text);
  }

  .task-pool > input,
  .task-pool > select {
    margin: 0 0 7px;
    min-height: 32px;
    font-size: 12.5px;
  }

  .pool-filters { margin: 2px 0 8px; }
  .pool-filters > summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    list-style: none;
    cursor: pointer;
    font-size: 12px;
    color: var(--cp-muted);
    padding: 4px 2px;
  }
  .pool-filters > summary::-webkit-details-marker { display: none; }
  .pool-filters > summary:hover { color: var(--cp-text); }
  .pool-filters select {
    width: 100%;
    min-height: 30px;
    padding: 4px 8px;
    margin: 5px 0;
    border: 1px solid var(--cp-border);
    border-radius: var(--cp-radius-sm);
    background: var(--cp-surface);
    color: var(--cp-text);
    font: inherit;
    font-size: 12px;
  }

  .task-pool h4 {
    margin: 12px 0 4px;
    font-size: 11.5px;
    font-weight: 600;
    color: var(--cp-muted);
  }

  .pool-card {
    padding: 10px 6px;
    border-bottom: 1px solid var(--cp-border-subtle);
    border-radius: var(--cp-radius-xs);
    transition: background-color .12s var(--cp-ease);
  }

  .pool-card:hover { background: var(--cp-surface); }
  .pool-card[draggable="true"] { cursor: grab; }
  .pool-card[draggable="true"]:active { cursor: grabbing; }

  .pool-card .task-title {
    display: block;
    font-size: 13px;
    font-weight: 550;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }

  .pool-card .hint {
    margin: 3px 0 0;
    font-size: 11.5px;
    overflow-wrap: anywhere;
    font-variant-numeric: tabular-nums;
  }

  .pool-card .urgency-tag { margin-top: 5px; }

  .pool-card-actions {
    display: flex;
    align-items: center;
    gap: 4px;
    margin-top: 6px;
  }

  .pool-card > .text-button,
  .pool-card-actions .text-button {
    min-height: 26px;
    padding: 0 7px;
    font-size: 11.5px;
    border-radius: var(--cp-radius-xs);
  }

  .task-pagination {
    position: sticky;
    top: 0;
    z-index: 3;
    background: var(--cp-bg);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    padding: 6px 0 8px;
    border-bottom: 1px solid var(--cp-border-subtle);
  }

  .task-pagination .control { min-height: 26px; padding: 0 8px; }
  .task-pagination .hint { font-size: 11px; text-align: center; font-variant-numeric: tabular-nums; }

  .scheduled-task-pool {
    margin-top: 12px;
    border-top: 1px solid var(--cp-border);
    padding-top: 10px;
  }

  .scheduled-task-pool > summary {
    cursor: pointer;
    font-size: 12px;
    font-weight: 600;
    color: var(--cp-muted);
    padding: 4px 0;
  }

  /* Weekly timeline */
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
    grid-template-columns: 50px repeat(7, minmax(108px, 1fr));
    min-width: 806px;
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

  /* Inline block editor */
  .arrange-editor {
    padding: 14px 16px;
    margin: 0 0 10px;
    background: var(--cp-surface);
    border: 1px solid var(--cp-accent-border);
    border-radius: var(--cp-radius);
    box-shadow: var(--cp-shadow-sm);
  }

  .plan-editor-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
    margin-bottom: 6px;
  }

  .plan-editor-header h3 {
    margin: 0;
    font-size: 14px;
    font-weight: 600;
    min-width: 0;
    overflow-wrap: anywhere;
    flex: 1 1 180px;
  }

  .plan-completion-hint { margin: 0 0 10px; }
  .plan-completion-error { margin: 6px 0; }

  .arrange-editor-fields {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 10px;
    margin-bottom: 10px;
  }

  .arrange-editor-actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    margin-top: 10px;
  }

  /* Collapsed analytics & comparison */
  .plan-analytics,
  .comparison-picker {
    border-top: 1px solid var(--cp-border);
    margin-top: 14px;
    padding-top: 10px;
  }

  .plan-analytics > summary,
  .comparison-picker > summary {
    cursor: pointer;
    font-size: 13px;
    font-weight: 600;
    color: var(--cp-text);
    padding: 4px 0;
  }

  .plan-analytics > summary .hint { margin-left: 10px; font-weight: 400; }

  .draft-dialog {
    position: sticky;
    bottom: 8px;
    z-index: 15;
    padding: 16px 18px;
    background: var(--cp-surface);
    border: 1px solid var(--cp-accent);
    border-radius: var(--cp-radius);
    box-shadow: var(--cp-shadow-md);
  }

  .draft-dialog h3 { margin: 0 0 8px; font-size: 15px; font-weight: 600; }
  .draft-dialog button { margin: 8px 8px 0 0; }

  /* =========================================================
   * 6. Settings Preferences Sheet
   * ========================================================= */
  .settings {
    max-width: 780px;
    margin: 0 auto;
    padding: 0;
  }

  .settings-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin: 0 0 14px;
  }

  .settings-heading h2 { margin: 0; }

  .general-settings {
    padding: 14px 18px;
    margin: 0 0 14px;
    background: var(--cp-surface);
    border: 1px solid var(--cp-border);
    border-radius: var(--cp-radius);
  }

  .settings-group-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 10px;
  }

  .settings-group-heading h3 { margin: 0; font-size: 13.5px; font-weight: 600; }

  .general-settings > .field,
  .theme-settings > .field {
    display: grid;
    grid-template-columns: 1fr minmax(170px, 230px);
    align-items: center;
    gap: 16px;
    padding: 7px 0;
    font-size: 13px;
    color: var(--cp-text);
  }

  .general-settings .field select,
  .theme-settings > .field select { margin: 0; }

  .theme-settings { margin: 0; padding: 0; }
  .theme-scope-options { font-size: 12px; padding-top: 8px; border-top: 1px solid var(--cp-border-subtle); margin-top: 6px; }
  .theme-scope-options > summary { display: flex; align-items: center; list-style: none; gap: 8px; cursor: pointer; color: var(--cp-muted); padding: 4px 0; }
  .theme-scope-options > summary::-webkit-details-marker { display: none; }
  .theme-scope-options > summary::after { content: '›'; font-size: 18px; line-height: 1; color: var(--cp-muted); transition: transform .15s var(--cp-ease); }
  .theme-scope-options[open] > summary::after { transform: rotate(90deg); }

  .theme-preview {
    display: flex;
    align-items: center;
    gap: 6px;
    width: fit-content;
    margin: 10px 0;
    padding: 6px 8px;
    background: var(--cp-bg);
    border: 1px solid var(--cp-border);
    border-radius: var(--cp-radius-sm);
  }

  .theme-preview span { display: block; width: 24px; height: 18px; border-radius: 4px; }
  .theme-preview-surface { background: var(--cp-surface); border: 1px solid var(--cp-border); }
  .theme-preview-accent { background: var(--cp-accent); }
  .theme-preview-text { background: var(--cp-text); }

  .theme-color-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px 16px;
    margin: 10px 0 12px;
  }

  .theme-color-pair { display: flex; align-items: center; gap: 8px; margin-top: 4px; }
  .theme-color-pair input[type="color"] { flex: none; width: 38px; height: 34px; min-height: 34px; padding: 2px; margin: 0; cursor: pointer; }
  .theme-color-pair input[type="text"] { min-width: 0; margin: 0; font-family: var(--cp-mono); font-size: 12.5px; }
  .theme-notice:empty { display: none; }
  .theme-notice { color: var(--cp-error-message); font-size: 12.5px; font-weight: 550; margin: 8px 0 0; }

  .planning-settings { margin: 0; padding: 0; }
  .planning-settings h3 { font-size: 13.5px; font-weight: 600; margin: 16px 0 8px; }

  .settings-section {
    background: var(--cp-surface);
    border: 1px solid var(--cp-border);
    border-radius: var(--cp-radius);
    margin: 0 0 8px;
    padding: 0 18px;
  }

  .settings-section > summary {
    display: flex;
    align-items: center;
    gap: 12px;
    list-style: none;
    padding: 13px 0;
    cursor: pointer;
    font-size: 13.5px;
    font-weight: 550;
    color: var(--cp-text);
  }

  .settings-section > summary::-webkit-details-marker { display: none; }
  .settings-section > summary::after {
    content: '›';
    font-size: 18px;
    line-height: 1;
    color: var(--cp-muted);
    margin-left: 4px;
    transition: transform .15s var(--cp-ease);
  }
  .settings-section[open] > summary::after { transform: rotate(90deg); }
  .settings-section[open] { padding-bottom: 16px; }
  .settings-section[open] > summary { margin-bottom: 12px; border-bottom: 1px solid var(--cp-border-subtle); }

  .summary-warning { color: var(--cp-error-on-bg); }

  .settings-actions { display: flex; flex-wrap: wrap; gap: 8px; margin: 10px 0; }

  .calendar-choice {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 9px 0;
    border-top: 1px solid var(--cp-border-subtle);
    font-size: 13px;
  }

  .calendar-choice:last-of-type { border-bottom: 1px solid var(--cp-border-subtle); }
  .calendar-choice input { width: 16px; height: 16px; flex: none; margin: 0; }
  .calendar-choice .hint { margin-top: 2px; font-size: 11.5px; }

  .extra-semesters > summary { cursor: pointer; font-size: 12.5px; margin: 10px 0; color: var(--cp-muted); }
  .extra-semester-row {
    display: grid;
    grid-template-columns: 2fr 1fr 1fr;
    gap: 12px;
    align-items: end;
    padding: 10px 0;
    border-bottom: 1px solid var(--cp-border-subtle);
  }

  .rule-card {
    display: grid;
    grid-template-columns: 56px 1fr 1fr 1.4fr 80px auto auto auto;
    gap: 8px;
    align-items: end;
    background: var(--cp-bg);
    border: 1px solid var(--cp-border-subtle);
    padding: 10px;
    border-radius: var(--cp-radius-sm);
    margin-bottom: 8px;
  }

  .rule-card .field { font-size: 11px; }
  .rule-card .text-button { min-height: 32px; padding: 0 7px; }

  .estimate-preview {
    background: var(--cp-assignment-bg);
    color: var(--cp-assignment-text);
    padding: 9px 12px;
    border-radius: var(--cp-radius-sm);
    margin: 10px 0 0;
    font-size: 12.5px;
    font-weight: 550;
  }

  .schedule-editor { margin-top: 12px; }
  .schedule-row {
    display: grid;
    grid-template-columns: 88px repeat(3, minmax(0, 1fr)) auto;
    align-items: end;
    gap: 10px;
    padding: 8px 0;
    border-bottom: 1px solid var(--cp-border-subtle);
  }
  .schedule-row strong { font-size: 12.5px; font-weight: 600; align-self: center; padding-top: 16px; font-variant-numeric: tabular-nums; }
  .schedule-row .field { font-size: 11px; }

  .reminder-rounds { display: grid; gap: 8px; margin: 10px 0; }
  .reminder-round {
    display: grid;
    grid-template-columns: 96px minmax(100px, 1fr) minmax(100px, 1fr);
    gap: 10px;
    align-items: end;
  }
  .reminder-round strong { font-size: 12.5px; font-weight: 600; align-self: center; padding-top: 16px; }
  .reminder-settings > .hint { max-width: 72ch; }
  .reminder-settings > [data-reminder-status] { font-size: 12px; margin: 8px 0; }

  .settings-save-bar {
    position: sticky;
    bottom: 0;
    z-index: 6;
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 8px 14px;
    padding: 12px 4px;
    margin-top: 16px;
    background: var(--cp-bg);
    border-top: 1px solid var(--cp-border);
  }

  .settings-save-bar [data-planning-settings-status] { flex-basis: 100%; margin: 0; font-size: 12px; }

  /* =========================================================
   * 7. Responsive Breakpoints
   * ========================================================= */
  @media (max-width: 900px) {
    .plan-config-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .rule-card { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .summary-cards, .form-grid { grid-template-columns: 1fr; }
    .arrange-editor-fields { grid-template-columns: 1fr; }
  }

  @media (max-width: 800px) {
    .header { padding: 8px 14px; flex-wrap: wrap; }
    .tabs { padding: 0 14px; }
    .content { padding: 14px; }
    .task-filters { grid-template-columns: 1fr; }
    .advanced-filter-fields { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .task-more-filters[open] { grid-column: auto; }
    .agenda-row {
      grid-template-columns: 18px minmax(0, 1fr) auto;
      gap: 4px 10px;
    }
    .agenda-meta { grid-column: 2; grid-row: 2; }
    .agenda-status { grid-column: 3; grid-row: 1 / span 2; }
    .task-bulk { position: static; }
    .plan-columns { grid-template-columns: 1fr; }
    .task-pool {
      height: 320px;
      border-right: 0;
      border-bottom: 1px solid var(--cp-border);
      padding: 0 0 12px;
    }
    .week-scroll { height: 500px; }
    .week-range { width: 100%; margin-left: 0; }
    .extra-semester-row { grid-template-columns: 1fr 1fr; }
    .extra-semester-row > .field:first-child { grid-column: 1 / -1; }
  }

  @media (max-width: 600px) {
    .backdrop { padding: 0; }
    .shell { border-radius: 0; border: 0; }
    .header { gap: 6px; padding: 8px 12px; }
    .identity h1 { font-size: 15px; }
    .controls:has(.month-name) { width: 100%; justify-content: space-between; }
    .month-nav { margin-right: 0; }
    .tabs {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 0;
      padding: 0 6px;
    }
    .tab { padding: 0 2px; font-size: 12px; min-width: 0; }
    .tab:last-child { margin-left: 0; }
    .content { padding: 12px; }
    .calendar-board .month, .calendar-board .weekday-row { min-width: 600px; }
    .task-presets { width: 100%; justify-content: space-between; }
    .task-presets .control { padding: 0 7px; font-size: 11.5px; min-height: 28px; }
    .task-more-filters > summary { width: 100%; justify-content: space-between; }
    .plan-toolbar { gap: 6px; }
    .plan-toolbar select { max-width: 170px; }
    .plan-toolbar [data-control-id="Generate balanced plan"] { margin-left: 0; }
    .plan-config-grid { grid-template-columns: 1fr; }
    .schedule-row { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
    .schedule-row strong { grid-column: 1 / -1; padding-top: 0; }
    .general-settings > .field,
    .theme-settings > .field { grid-template-columns: 1fr minmax(130px, 165px); gap: 10px; }
    .theme-color-grid { grid-template-columns: 1fr; }
    .reminder-round { grid-template-columns: 1fr 1fr; }
    .reminder-round > strong { grid-column: 1 / -1; padding-top: 0; }
    .rule-card { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .skeleton-day { padding: 8px 4px; min-height: 60px; }
    .detail { width: 100%; }
  }
`;
