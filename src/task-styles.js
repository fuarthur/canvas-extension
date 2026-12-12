export const taskStyles = `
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

  .task-group {
    margin: 4px 0 18px;
    border-radius: var(--cp-radius-lg);
    border: 1px solid var(--cp-border);
    background: var(--cp-surface);
    box-shadow: var(--cp-shadow-sm);
  }
  .task-group-header {
    display: flex; align-items: baseline; justify-content: space-between; gap: 12px;
    padding: 11px 16px; border-bottom: 1px solid var(--cp-border);
    font-size: 12px; font-weight: 560; color: var(--cp-muted);
    font-variant-numeric: tabular-nums;
  }
  .task-group-header > span { flex-shrink: 0; }
  .task-group-header > h3 { overflow-wrap: anywhere; }

  .task-group h3 {
    margin: 0;
    font-size: 14px;
    font-weight: 620;
    color: var(--cp-text);
    letter-spacing: -.015em;
  }

  .task-group.overdue-group h3 { color: var(--cp-error-on-bg); }

  .agenda-row {
    display: grid;
    grid-template-columns: 18px minmax(180px, 1fr) minmax(190px, .65fr) auto;
    align-items: center;
    gap: 14px;
    padding: 12px 16px;
    border-bottom: 1px solid var(--cp-border-subtle);
    border-radius: var(--cp-radius-xs);
    background: transparent;
    transition: background-color .12s var(--cp-ease);
  }

  .agenda-row:last-child { border-bottom: 0; }
  .agenda-row:hover { background: var(--cp-hover); }
  .agenda-row.selected { background: var(--cp-accent-soft); }
  .agenda-row input[type="checkbox"] { width: 16px; height: 16px; margin: 0; cursor: pointer; }

  .agenda-title { min-width: 0; overflow-wrap: anywhere; }
  .agenda-title .task-title { font-size: 14.5px; font-weight: 600; line-height: 1.4; }
  .agenda-title p { margin: 3px 0 0; font-size: 12px; }
  .agenda-title p:not(:empty)::before {
    content: ''; display: inline-block; width: 8px; height: 8px; background: var(--course-color);
    margin: 0 7px 1px 0; border-radius: 3px;
  }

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
    display: flex; flex-wrap: wrap; min-width: 0; max-width: 164px;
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
    width: 32px;
    height: 32px;
    border: 1px solid var(--cp-input-border);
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

  @media (max-width:800px) {
    .task-filters { grid-template-columns: 1fr; }
    .advanced-filter-fields { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .task-more-filters[open] { grid-column: auto; }
    .agenda-row {
      grid-template-columns: 18px minmax(0, 1fr) auto;
      gap: 4px 10px;
    }
    .agenda-meta { grid-column: 2; grid-row: 2; flex-direction: row; flex-wrap: wrap; gap: 2px 10px; }
    .agenda-status { grid-column: 3; grid-row: 1 / span 2; max-width: 85px; font-size: 11px; text-align: right; }
    .task-bulk { position: static; }
  }
  @media (max-width:600px) {
    .task-presets { width: 100%; justify-content: space-between; }
    .task-presets .control { padding: 0 7px; font-size: 11.5px; min-height: 28px; }
    .task-more-filters > summary { width: 100%; justify-content: space-between; }
  }
  .task-topbar { margin-bottom: 17px; }
  .content .task-topbar h2 { margin: 0; font-size: 26px; letter-spacing: -.035em; font-weight: 670; }
  .preset-count {
    min-width: 19px; padding: 3px 4px; border-radius: 5px;
    font-size: 11px; font-weight: 610; font-variant-numeric: tabular-nums;
  }
  .task-presets .control[aria-pressed="true"] .preset-count { color: var(--cp-accent-text); background: var(--cp-accent-soft); }
  .task-match-info { display: flex; align-items: center; gap: 10px; color: var(--cp-muted); font-size: 13px; }
  .task-match-info span + span { border-left: 1px solid var(--cp-input-border); padding-left: 10px; }
  .task-feedback {
    position: sticky; top: 0; z-index: 2;
    display: flex; align-items: center; justify-content: space-between; gap: 10px;
    padding: 6px 12px; margin: 10px 0;
    background: var(--cp-surface); border: 1px solid var(--cp-border);
    border-radius: var(--cp-radius); box-shadow: var(--cp-shadow-sm);
  }
  .task-feedback p { margin: 0; }
  .task-feedback .text-button { color: var(--cp-accent-text); }
  .show-more-tasks { display: flex; margin: 0 auto; }
  .task-list-tools { flex-wrap: wrap; }
  @media (max-width: 800px) {
    .task-topbar { gap: 12px; margin-bottom: 10px; }
    .content .task-topbar h2 { font-size: 22px; }
    .task-presets { width: 100%; justify-content: space-between; }
    .task-presets .control { flex: 1; padding-inline: 6px; }
    .task-filters { grid-template-columns: minmax(0,1fr) auto; align-items: end; }
    .task-filters > .field:first-child, .task-more-filters[open] { grid-column: 1 / -1; }
    .task-more-filters > summary { gap: 6px; }
    .task-more-filters .field:not(:first-child) { min-width: 0; }
    .task-group { margin-bottom: 12px; }
    .agenda-row { padding: 12px 13px; }
    .task-group-header { padding: 9px 13px; }
  }
  @media (max-width: 540px) {
    .task-presets .control { flex-direction: column; gap: 4px; min-height: 46px; padding: 2px 4px; }
    .preset-count { padding: 2px 5px; font-size: 11.5px; }
    .task-feedback { top: 2px; }
    .agenda-title .task-title { font-size: 14px; }
    .task-match-info { font-size: 12px; }
    .task-group-header > span { font-size: 12px; }
    .agenda-deadline { font-size: 11.5px; }
    .agenda-effort { font-size: 11.5px; }
  }
  @media (max-width: 374px) {
    .task-presets .control { padding: 2px; font-size: 10.5px; }
  }
`;
