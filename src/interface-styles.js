// Core minimalist design system: tokens, shell chrome, controls, forms and shared states.
// Single source of truth for the base layer — zero duplicate override cascades.
export const interfaceStyles = `
  :host {
    all: initial;
    --cp-font: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
    --cp-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    --cp-radius-xs: 5px;
    --cp-radius-sm: 7px;
    --cp-radius: 13px;
    --cp-radius-lg: 14px;
    --cp-ease: cubic-bezier(.22, 1, .36, 1);
    font-family: var(--cp-font);
    font-size: 13.5px;
    line-height: 1.5;
    color: var(--cp-text);
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }

  *, *::before, *::after { box-sizing: border-box; }

  [hidden] { display: none !important; }

  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px !important;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
    border: 0;
  }

  /* Browser surfaces */
  ::selection { background: var(--cp-accent); color: var(--cp-on-accent); }
  input, select, textarea { caret-color: var(--cp-accent); }
  input[type="checkbox"] { accent-color: var(--cp-accent); }
  input::placeholder { color: var(--cp-muted); opacity: .8; }
  a { color: var(--cp-accent-text); text-underline-offset: 3px; }
  button, a, summary, input, select { touch-action: manipulation; }

  button:focus-visible,
  summary:focus-visible,
  input:focus-visible,
  select:focus-visible,
  a:focus-visible,
  [tabindex]:focus-visible {
    outline: 2px solid var(--cp-accent);
    outline-offset: 2px;
  }

  /* Quiet custom scrollbars */
  ::-webkit-scrollbar { width: 8px; height: 8px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb {
    background: var(--cp-border);
    border-radius: 999px;
    border: 2px solid transparent;
    background-clip: content-box;
  }
  ::-webkit-scrollbar-thumb:hover { background: var(--cp-input-border); background-clip: content-box; }

  /* Modal shell */
  .backdrop {
    position: fixed;
    inset: 0;
    z-index: 2147483647;
    background: var(--cp-backdrop, rgba(15, 23, 36, .42));
    display: flex;
    padding: 18px;
  }

  .shell {
    position: relative;
    width: min(1520px, 100%);
    height: 100%;
    margin: auto;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    background: var(--cp-bg);
    border: 1px solid var(--cp-border);
    border-radius: var(--cp-radius-lg);
    box-shadow: var(--cp-shadow-lg, 0 24px 64px rgba(15, 23, 42, .18));
  }

  :host([data-embedded]) .backdrop { padding: 0; background: var(--cp-bg); }
  :host([data-embedded]) .shell { width: 100%; border: 0; border-radius: 0; box-shadow: none; }
  .header {
    display: grid;
    grid-template-columns: minmax(max-content, 1fr) auto minmax(max-content, 1fr);
    align-items: center;
    gap: 12px;
    padding: 0 24px;
    background: var(--cp-surface);
    border-bottom: 1px solid var(--cp-border);
  }
  .identity, .controls, .tabs, .month-nav {
    display: flex;
    align-items: center;
    gap: 5px;
  }
  .brand-mark {
    display: grid;
    place-items: center;
    width: 33px;
    height: 33px;
    background: var(--cp-accent);
    color: var(--cp-on-accent);
    border-radius: 10px;
    margin-right: 5px;
  }
  .brand-mark .ui-icon { width: 24px; height: 24px; }
  .identity h1 {
    margin: 0;
    font-size: 17px;
    font-weight: 680;
    letter-spacing: -.035em;
    white-space: nowrap;
  }
  .controls { justify-content: end; }
  .controls .open-search {
    color: var(--cp-muted);
    padding: 0 8px;
    gap: 8px;
    margin-right: 5px;
    background: var(--cp-bg);
  }
  kbd { font: inherit; font-size: 11px; }
  .month-nav { margin-bottom: 18px; }
  .content h2.month-name {
    margin: 0 16px 0 0;
    font-size: 26px;
    letter-spacing: -.035em;
    font-weight: 680;
    font-variant-numeric: tabular-nums;
  }
  .tabs { gap: clamp(4px,1vw,18px); }
  .tab {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 64px;
    gap: 7px;
    padding: 0 6px;
    border: 0;
    border-radius: 0;
    background: transparent;
    color: var(--cp-muted);
    font-size: 14px;
    font-weight: 540;
    transition: color .16s var(--cp-ease), box-shadow .16s var(--cp-ease);
  }
  .tab:hover { color: var(--cp-text); }
  .tab[aria-selected="true"] {
    color: var(--cp-accent-text);
    box-shadow: inset 0 -3px var(--cp-accent);
    font-weight: 650;
  }
  .tab:focus-visible { outline-offset: -4px; }

  .content {
    flex: 1;
    overflow: auto;
    padding: 24px clamp(18px, 2.6vw, 46px) 32px;
    min-height: 0;
    scroll-padding: 20px;
  }

  .content:has(.settings) { padding-bottom: 0; }

  .content h2 {
    margin: 0 0 14px;
    font-size: 17px;
    font-weight: 600;
    letter-spacing: -.02em;
    line-height: 1.3;
    color: var(--cp-text);
    text-wrap: balance;
  }

  /* Uniform SVG icons */
  .ui-icon {
    width: 16px;
    height: 16px;
    flex: none;
    vertical-align: middle;
  }

  /* Standardized controls */
  button { font: inherit; cursor: pointer; }
  button:disabled { cursor: default; opacity: .52; }

  .control,
  .close,
  .more,
  .text-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-height: 32px;
    padding: 0 11px;
    border: 1px solid var(--cp-border);
    border-radius: var(--cp-radius-sm);
    background: var(--cp-surface);
    color: var(--cp-text);
    font-size: 12.5px;
    font-weight: 500;
    line-height: 1;
    white-space: nowrap;
    transition: background-color .14s var(--cp-ease), border-color .14s var(--cp-ease), color .14s var(--cp-ease), box-shadow .14s var(--cp-ease);
  }

  .control:hover:not(:disabled),
  .more:hover:not(:disabled) {
    background: var(--cp-hover);
    border-color: var(--cp-input-border);
  }

  .control:active:not(:disabled) { transform: translateY(.5px); }

  .primary {
    background: var(--cp-accent);
    color: var(--cp-on-accent);
    border-color: var(--cp-accent);
    font-weight: 550;
    box-shadow: var(--cp-shadow-sm);
  }

  .primary:hover:not(:disabled) {
    background: var(--cp-accent-hover);
    border-color: var(--cp-accent-hover);
    color: var(--cp-on-accent);
  }

  .text-button {
    border-color: transparent;
    background: transparent;
    color: var(--cp-muted);
    padding: 0 8px;
    font-weight: 500;
  }

  .text-button:hover:not(:disabled) {
    background: var(--cp-hover);
    color: var(--cp-text);
    border-color: transparent;
  }

  .icon-button,
  .close {
    width: 32px;
    min-width: 32px;
    min-height: 32px;
    padding: 0;
    border-color: transparent;
    background: transparent;
    color: var(--cp-muted);
    border-radius: var(--cp-radius-sm);
  }

  .icon-button:hover:not(:disabled),
  .close:hover:not(:disabled) {
    background: var(--cp-hover);
    color: var(--cp-text);
    border-color: transparent;
  }

  .close { font-size: 18px; line-height: 1; }

  .task-title {
    border: 0;
    padding: 0;
    background: transparent;
    text-align: left;
    font-weight: 550;
    color: var(--cp-text);
    cursor: pointer;
    transition: color .12s var(--cp-ease);
  }

  .task-title:hover { color: var(--cp-accent-text); }

  /* Form controls */
  .field {
    display: block;
    margin: 0;
    min-width: 0;
    font-size: 12px;
    font-weight: 500;
    color: var(--cp-muted);
    line-height: 1.4;
  }

  .field input,
  .field select,
  .task-pool > input,
  .task-pool > select,
  .plan-toolbar select,
  .view-tools select {
    display: block;
    width: 100%;
    max-width: 100%;
    min-height: 34px;
    margin-top: 5px;
    padding: 6px 10px;
    border: 1px solid var(--cp-border);
    border-radius: var(--cp-radius-sm);
    background: var(--cp-surface);
    color: var(--cp-text);
    font: inherit;
    font-size: 13px;
    font-weight: 400;
    transition: border-color .14s var(--cp-ease), box-shadow .14s var(--cp-ease);
  }

  .plan-toolbar select,
  .view-tools select {
    display: inline-block;
    width: auto;
    margin-top: 0;
    min-height: 32px;
    padding: 4px 10px;
    font-size: 12.5px;
  }

  .field input:hover:not(:disabled),
  .field select:hover:not(:disabled),
  .task-pool > input:hover:not(:disabled),
  .task-pool > select:hover:not(:disabled),
  .plan-toolbar select:hover:not(:disabled) {
    border-color: var(--cp-input-border);
  }

  .field input:focus,
  .field select:focus,
  .task-pool > input:focus,
  .task-pool > select:focus,
  .plan-toolbar select:focus {
    border-color: var(--cp-accent);
  }

  .field:has(> input[type="checkbox"]) {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    font-size: 13px;
    color: var(--cp-text);
  }

  .field input[type="checkbox"] {
    flex: none;
    width: 16px;
    height: 16px;
    min-height: 0;
    margin: 0;
    padding: 0;
    cursor: pointer;
  }

  .check {
    display: flex;
    align-items: center;
    gap: 9px;
    margin: 12px 0;
    font-size: 13px;
    font-weight: 500;
    color: var(--cp-text);
    cursor: pointer;
  }

  .check input { width: 16px; height: 16px; margin: 0; flex: none; }

  .form-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
    margin: 12px 0;
  }

  .view-tools {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }

  /* Text feedback & pills */
  .hint {
    margin: 0;
    font-size: 12px;
    line-height: 1.5;
    color: var(--cp-muted);
  }

  .notice {
    margin: 8px 0;
    font-size: 12.5px;
    font-weight: 550;
    color: var(--cp-error-on-bg) !important;
  }

  .success {
    margin: 8px 0;
    font-size: 12.5px;
    font-weight: 550;
    color: var(--cp-success-on-bg);
  }

  .settings .notice,
  .detail .notice,
  .draft-dialog .notice,
  .plan-day .notice {
    color: var(--cp-error-message) !important;
  }

  .settings .success,
  .detail .success,
  .plan-status .success {
    color: var(--cp-success-on-bg);
  }

  .detail .success { color: var(--cp-success-message); }

  .hint:empty,
  .notice:empty,
  .success:empty,
  .draft-notice:empty {
    display: none;
  }

  .urgency-tag {
    display: inline-flex;
    align-items: center;
    font-size: 11px;
    font-weight: 550;
    line-height: 1.2;
    padding: 3px 7px;
    border-radius: 999px;
    background: var(--cp-raised);
    color: var(--cp-muted);
    font-variant-numeric: tabular-nums;
  }

  .urgency-tag.red { background: var(--cp-error-bg); color: var(--cp-error-text); }
  .urgency-tag.yellow { background: var(--cp-warning-bg); color: var(--cp-warning-text); }

  /* Status, loading & empty states */
  .status {
    background: var(--cp-surface);
    border: 1px solid var(--cp-border);
    border-radius: var(--cp-radius);
    padding: 20px;
    color: var(--cp-text);
    margin-bottom: 14px;
  }

  .status.error {
    border-color: var(--cp-error-border);
    background: var(--cp-error-bg);
    color: var(--cp-error-text);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    padding: 12px 16px;
  }

  .status.error p { margin: 0; font-size: 13px; }

  .loading-title,
  .calendar-updating {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 12.5px;
    color: var(--cp-muted);
    margin: 0 0 12px;
  }

  .loading-spinner {
    display: inline-block;
    width: 15px;
    height: 15px;
    flex: none;
    border: 1.8px solid var(--cp-border);
    border-top-color: var(--cp-accent);
    border-radius: 50%;
    animation: calendar-spin .85s linear infinite;
  }

  .calendar-skeleton {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 1px;
    background: var(--cp-border);
    border: 1px solid var(--cp-border);
    border-radius: var(--cp-radius);
    overflow: hidden;
    margin-top: 16px;
  }

  .skeleton-day { padding: 12px 10px; min-height: 86px; background: var(--cp-surface); }
  .skeleton-date,
  .skeleton-event {
    display: block;
    border-radius: 4px;
    background: var(--cp-raised);
    animation: calendar-pulse 1.6s ease-in-out infinite;
  }
  .skeleton-date { width: 20px; height: 11px; }
  .skeleton-event { width: 82%; height: 15px; margin-top: 14px; }

  @keyframes calendar-spin { to { transform: rotate(360deg); } }
  @keyframes calendar-pulse { 50% { opacity: .4; } }

  .empty-state {
    max-width: 460px;
    margin: 36px auto;
    padding: 36px 28px;
    text-align: center;
    background: var(--cp-surface);
    border: 1px solid var(--cp-border);
    border-radius: var(--cp-radius-lg);
  }

  .empty-state h3 {
    margin: 0 0 6px;
    font-size: 17px;
    font-weight: 600;
    letter-spacing: -.015em;
    color: var(--cp-text);
  }

  .empty-state p {
    margin: 0 0 18px;
    font-size: 13px;
    color: var(--cp-muted);
  }

  /* Shared disclosures */
  .help-disclosure {
    margin: 10px 0 0;
    font-size: 12px;
    color: var(--cp-muted);
  }

  .help-disclosure > summary {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    list-style: none;
    cursor: pointer;
    min-height: 26px;
    padding: 2px 6px;
    border-radius: var(--cp-radius-xs);
    color: var(--cp-muted);
    font-size: 12px;
    transition: background-color .14s var(--cp-ease), color .14s var(--cp-ease);
  }

  .help-disclosure > summary::-webkit-details-marker { display: none; }
  .help-disclosure > summary:hover { background: var(--cp-hover); color: var(--cp-text); }
  .help-disclosure > summary::before { content: '?'; display: inline-grid; place-items: center; width: 15px; height: 15px; border-radius: 50%; border: 1px solid var(--cp-input-border); font-size: 10px; font-weight: 600; }
  .help-disclosure p { max-width: 72ch; margin: 6px 0 0; }

  .disclosure-title { flex: 1; min-width: 0; }
  .disclosure-value {
    color: var(--cp-muted);
    font-size: 12px;
    font-weight: 400;
    text-align: right;
    max-width: 48%;
    overflow-wrap: anywhere;
  }

  @media (max-width: 1130px) {
    .header { padding: 0 18px; }
    .tabs { gap: 8px; }
    .tab { font-size: 13px; gap: 5px; }
    .open-search kbd { display: none; }
  }
  @media (max-width: 970px) {
    .header { grid-template-columns: 1fr auto; gap: 0; padding: 9px 16px 0; }
    .tabs { grid-column: 1 / -1; grid-row: 2; justify-content: space-between; }
    .tab { min-height: 44px; }
  }
  @media (max-width: 640px) {
    .header { padding: 6px 12px 0; }
    .tabs { gap: 2px; }
    .tab { flex-direction: column; flex: 1 1 auto; gap: 2px; min-height: 52px; padding: 3px 1px 6px; font-size: clamp(10.5px, 2.9vw, 12px); }
    .tab .ui-icon { width: 18px; height: 18px; }
    .brand-mark { width: 28px; height: 28px; border-radius: 8px; margin-right: 3px; }
    .brand-mark .ui-icon { width: 21px; height: 21px; }
    .identity h1 { font-size: 15px; }
    .controls { gap: 1px; }
    .controls .open-search { margin-right: 0; width: 34px; padding: 0; border-color: transparent; background: none; }
    .controls .open-search span { display: none; }
    .controls .ui-icon { width: 18px; height: 18px; }
    .month-nav { gap: 3px; margin-bottom: 12px; }
    .content h2.month-name { margin-right: auto; font-size: clamp(17px, 5.4vw, 22px); }
  }
  @media (pointer: coarse) {
    .control, .text-button, .close, .quick-complete { min-height: 40px; }
    .quick-complete, .icon-button, .close { min-width: 40px; }
  }

  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { transition: none !important; animation: none !important; }
  }
`;
