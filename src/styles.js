import {detailStyles} from './detail-styles.js';
import {plannerStyles} from './planner-styles.js';
import {settingsStyles} from './settings-styles.js';
import {taskStyles} from './task-styles.js';
import {workloadStyles} from './workload-styles.js';
import {weekStyles} from './week-styles.js';
import {chartStyles} from './chart-styles.js';
import {focusStyles} from './focus-styles.js';
import {monthStyles} from './month-styles.js';
import {todayStyles} from './today-styles.js';
import {searchStyles} from './search-styles.js';
import {interfaceStyles} from './interface-styles.js';

export const styles = `
${interfaceStyles}
${searchStyles}
${todayStyles}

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

${chartStyles}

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

${taskStyles}
${detailStyles}
${plannerStyles}
${settingsStyles}

  @media (max-width: 900px) {
    .plan-config-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .rule-card { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .summary-cards, .form-grid { grid-template-columns: 1fr; }
    .arrange-editor-fields { grid-template-columns: 1fr; }
  }

  @media (max-width: 800px) {
    .content { padding: 14px; }
    .plan-columns { grid-template-columns: 1fr; }
    .task-pool {
      height: 320px;
      border-right: 0;
      border-bottom: 1px solid var(--cp-border);
      padding: 0 0 12px;
    }
    .extra-semester-row { grid-template-columns: 1fr 1fr; }
    .extra-semester-row > .field:first-child { grid-column: 1 / -1; }
  }

  @media (max-width: 600px) {
    .backdrop { padding: 0; }
    .shell { border-radius: 0; border: 0; }
    .content { padding: 12px; }
    .plan-toolbar { gap: 6px; }
    .plan-toolbar select { max-width: 170px; }
    .plan-toolbar [data-control-id="Generate balanced plan"] { margin-left: 0; }
    .plan-config-grid { grid-template-columns: 1fr; }
    .schedule-row { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
    .schedule-row strong { grid-column: 1 / -1; padding-top: 0; }
    .general-settings > .field,
    .theme-settings > .field { grid-template-columns: 1fr minmax(112px, 45%); gap: 8px; }
    .theme-settings > .field { grid-template-columns: auto 1fr minmax(112px,45%); }
    .general-settings, .settings-section { padding-inline: 12px; }
    .settings .setting-icon { width: 26px; height: 26px; padding: 5px; }
    .settings-section > summary, .settings-group-heading { gap: 8px; }
    .settings-section > summary { padding-block: 12px; }
    .settings-section > summary .disclosure-value { max-width: 40%; }
    .settings-section > summary::after { margin-left: 0; }
    .settings-heading { margin-bottom: 10px; }
    .settings-zone { font-size: 11px; }
    .theme-preview span { width: 16px; height: 16px; }
    .theme-color-grid { grid-template-columns: 1fr; }
    .reminder-round { grid-template-columns: 1fr 1fr; }
    .reminder-round > strong { grid-column: 1 / -1; padding-top: 0; }
    .rule-card { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .skeleton-day { padding: 8px 4px; min-height: 60px; }
    .detail { width: 100%; }
  }
${monthStyles}
${focusStyles}
${weekStyles}
${workloadStyles}
`;
