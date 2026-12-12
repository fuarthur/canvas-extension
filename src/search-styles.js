export const searchStyles = `
  .quick-find {
    position: absolute;
    inset: 0;
    background: var(--cp-backdrop);
    display: flex;
    justify-content: center;
    align-items: flex-start;
    padding: clamp(14px, 10vh, 120px) 14px 14px;
    z-index: 12;
  }
  .quick-find-panel {
    width: min(590px, 100%);
    max-height: min(690px, 100%);
    display: flex;
    flex-direction: column;
    background: var(--cp-surface);
    box-shadow: var(--cp-shadow-lg);
    border: 1px solid var(--cp-border);
    border-radius: 17px;
    overflow: hidden;
  }
  .quick-find-header, .quick-find-footer, .quick-find-pages {
    display: flex;
    align-items: center;
    gap: 10px;
    color: var(--cp-muted);
  }
  .quick-find-header { border-bottom: 1px solid var(--cp-border); padding: 12px 16px; }
  .quick-find-header .ui-icon { width: 20px; height: 20px; }
  .quick-find-header input[type="search"] {
    min-width: 0;
    padding: 0;
    flex: 1;
    border: none;
    background: none;
    box-shadow: none;
    outline: none;
    font-size: 16px;
  }
  .quick-find-header:focus-within { border-color: var(--cp-accent); }
  .quick-find-list { overflow-y: auto; overscroll-behavior: contain; padding: 6px; }
  .quick-find-option {
    padding: 10px 12px;
    display: flex;
    gap: 14px;
    align-items: center;
    border-radius: 9px;
    cursor: pointer;
  }
  .quick-find-option:hover { background: var(--cp-hover); }
  .quick-find-option[aria-selected="true"] { background: var(--cp-accent-soft); color: var(--cp-accent-text); }
  .quick-find-copy { display: grid; gap: 2px; min-width: 0; flex: 1; }
  .quick-find-copy > * { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .quick-find-copy small, .quick-find-meta { font-size: 12px; color: var(--cp-muted); }
  .quick-find-option[aria-selected="true"] :is(small,.quick-find-meta) { color: inherit; }
  .quick-find-meta { display: grid; text-align: right; }
  .quick-find-meta .overdue { color: var(--cp-error-message); font-weight: 650; }
  .quick-find-empty { text-align: center; padding: 24px; color: var(--cp-muted); }
  .quick-find-footer { justify-content: space-between; border-top: 1px solid var(--cp-border); font-size: 12px; padding: 10px 18px; }
  @media (max-width: 600px) {
    .quick-find { padding: 8px; }
    .quick-find-option { gap: 9px; padding: 10px 8px; }
    .quick-find-option > svg, .quick-find-hint { display: none; }
    .quick-find-meta { max-width: 36%; }
    .quick-find-header { gap: 6px; padding: 10px; }
  }
`;
