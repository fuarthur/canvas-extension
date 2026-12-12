export const plannerStyles = `
  .planner-workbench { display: flex; flex-direction: column; gap: 10px; }

  .plan-progress {
    background: var(--cp-surface); border: 1px solid var(--cp-border);
    border-radius: var(--cp-radius); padding: 0 14px; font-variant-numeric: tabular-nums;
  }
  .plan-progress > summary { font-size: 14px; cursor: pointer; font-weight: 630; padding: 11px 0; }
  .study-record-total { color: var(--cp-accent-text); margin-left: 14px; font-size: 13px; white-space: nowrap; }
  .plan-progress > p { margin: 0 0 10px; }
  .study-records { margin: 0; padding: 0; max-height: min(280px,38vh); overflow-y: auto; }
  .study-records li {
    display: grid; align-items: center; grid-template-columns: minmax(0,1fr) auto auto;
    gap: 6px 18px; padding: 11px 2px; border-top: 1px solid var(--cp-border); font-size: 13px;
  }
  .study-records li > div { display: grid; overflow-wrap: anywhere; gap: 3px; }
  .study-records span.hint { margin: 0; font-size: 12px; }
  .study-records .control { border-color: var(--cp-accent-border); color: var(--cp-accent-text); background: var(--cp-accent-soft); }
  .recorded-minutes, .block-minutes { display: inline-flex; align-items: center; font-weight: 620; gap: 4px; }
  .recorded-minutes { color: var(--cp-success-text); }
  @media (max-width: 610px) {
    .plan-progress { padding: 0 10px; }
    .study-records li { grid-template-columns: minmax(0,1fr) auto; }
    .study-records li > div { grid-column: 1 / -1; }
    .study-record-total { margin-left: 8px; }
  }

  .plan-start {
    width: min(100%, 1040px);
    margin: clamp(14px, 7vh, 68px) auto 0;
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(330px, .95fr);
    align-items: center;
    gap: clamp(26px, 6vw, 88px);
    font-variant-numeric: tabular-nums;
  }
  .plan-start-copy:only-child { grid-column: 1 / -1; max-width: 600px; }
  .plan-start-copy h2 { font-size: clamp(28px, 3.5vw, 42px); margin: 16px 0; line-height: 1.1; letter-spacing: -.042em; font-weight: 695; }
  .plan-start-copy .hint { font-size: 14px; max-width: 45ch; margin: 10px 0; }
  .plan-start-dates, .plan-start-actions, .plan-start-total, .plan-start-capacity-title {
    display: flex;
    flex-wrap: wrap;
    gap: 9px;
    align-items: center;
  }
  .plan-start-dates { color: var(--cp-muted); font-size: 13px; }
  .plan-start-dates .ui-icon { color: var(--cp-accent-text); }
  .plan-start-total { font-size: 17px; }
  .plan-start-total span { padding-left: 10px; border-left: 1px solid var(--cp-border); }
  .plan-start-actions { margin-top: 24px; }
  .plan-start-actions .control { min-height: 40px; padding-inline: 16px; font-size: 14px; }
  .plan-start-capacity {
    background: var(--cp-surface);
    border: 1px solid var(--cp-border);
    border-radius: var(--cp-radius-lg);
    padding: 24px;
    box-shadow: var(--cp-shadow-sm);
  }
  .plan-start-capacity-title { justify-content: space-between; margin-bottom: 2px; font-size: 17px; }
  .plan-start-capacity-title h3 { margin: 0; font-size: inherit; }
  .plan-start-capacity ul { list-style: none; padding: 0; margin: 8px 0 0; }
  .plan-start-capacity li {
    display: grid;
    grid-template-columns: 94px minmax(0,1fr) 64px;
    align-items: center;
    gap: 6px;
    padding: 8px 0;
  }
  .plan-start-capacity li strong { text-align: right; font-weight: 560; }
  .capacity-track { height: 9px; border-radius: 10px; background: var(--cp-bg); }
  .capacity-track i { display: block; height: 100%; border-radius: inherit; background: var(--cp-chart-2); }
  @media (max-width: 790px) {
    .plan-start { grid-template-columns: minmax(0,1fr); max-width: 520px; margin-top: 10px; gap: 22px; }
    .plan-start-copy h2 { margin: 12px 0; }
    .plan-start-actions { margin-top: 16px; }
    .plan-start-actions .control { padding-inline: 12px; font-size: 13px; }
    .plan-start-capacity { padding: 15px; }
    .plan-start-capacity-title { font-size: 15px; }
    .plan-start-capacity li { font-size: 12px; padding: 6px 0; }
    .plan-start-dates { font-size: 12px; }
  }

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

  .preview-body {
    display: grid;
    grid-template-columns: minmax(340px, 40%) minmax(0, 1fr);
    gap: 22px;
    border-top: 1px solid var(--cp-border);
  }
  .study-blocks, .preview-workload { min-width: 0; }
  .study-block-heading { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin: 14px 0; }
  .study-block-heading strong { font-size: 14px; font-weight: 620; }
  .study-block-heading .hint { margin: 0; font-size: 12px; }
  .study-block-list { max-height: 315px; overflow: auto; padding-right: 6px; }
  .study-block-list h4 {
    margin: 12px 0 3px; position: sticky; top: 0;
    background: var(--cp-surface); color: var(--cp-muted);
    padding: 4px 0; font-size: 12px; font-weight: 600;
  }
  .study-block-list h4:first-child { margin-top: 0; }
  .study-block {
    display: grid; grid-template-columns: auto minmax(0,1fr) auto; gap: 12px;
    padding: 9px 0; align-items: baseline; font-size: 13px;
    border-bottom: 1px solid var(--cp-border-subtle);
  }
  .study-block time { color: var(--cp-accent-text); font-size: 12px; font-variant-numeric: tabular-nums; }
  .study-block-title { overflow-wrap: anywhere; font-weight: 560; }
  .study-block .hint { margin: 0; }
  @media (max-width: 900px) {
    .preview-body { grid-template-columns: 1fr; gap: 10px; }
    .study-block-list { max-height: 265px; }
  }
  @media (max-width: 500px) {
    .generated-preview { padding: 13px 12px; }
    .study-block { grid-template-columns: minmax(0,1fr) auto; gap: 3px 10px; }
    .study-block time { grid-column: 1 / -1; }
  }

  .generated-preview .notice { color: var(--cp-error-message) !important; }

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
    position: fixed;
    inset: 0;
    margin: auto;
    width: min(440px, calc(100vw - 28px));
    max-height: calc(100dvh - 32px);
    overflow: auto;
    color: var(--cp-text);
    padding: 22px;
    background: var(--cp-surface);
    border: 1px solid var(--cp-accent);
    border-radius: var(--cp-radius);
    box-shadow: var(--cp-shadow-md);
  }

  .draft-dialog::backdrop { background: rgba(9, 22, 40, .48); }
  .draft-dialog h3 { margin: 0 0 8px; font-size: 15px; font-weight: 600; }
  .draft-dialog button { margin: 8px 8px 0 0; }
`;
