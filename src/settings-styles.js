export const settingsStyles = `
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

  .settings-heading h2 { margin: 0; font-size: clamp(23px, 2.2vw, 28px); letter-spacing: -.035em; }
  .settings-zone { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--cp-muted); }
  .settings-zone .ui-icon { width: 15px; height: 15px; }
  .settings .setting-icon {
    color: var(--cp-accent-text);
    background: var(--cp-accent-soft);
    padding: 6px;
    width: 30px;
    height: 30px;
    border-radius: 9px;
    flex: none;
  }
  .settings-section[open] .setting-icon { background: var(--cp-accent); color: var(--cp-on-accent); }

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

  .settings-group-heading h3 { flex: 1; margin: 0; font-size: 15px; font-weight: 640; }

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

  .theme-settings > .field { grid-template-columns: auto 1fr minmax(170px, 230px); }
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
    width: fit-content;
    padding-left: 4px;
  }
  .theme-preview span { display: block; width: 19px; height: 19px; margin-left: -4px; border: 2px solid var(--cp-surface); border-radius: 50%; }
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

  .settings-section > summary:hover .disclosure-title { color: var(--cp-accent-text); }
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
`;
