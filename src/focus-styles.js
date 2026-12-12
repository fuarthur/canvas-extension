export const focusStyles = `
  .focus-overlay {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    padding: 14px;
    z-index: 15;
    background: rgba(9,24,49,.64);
    backdrop-filter: blur(9px);
    overscroll-behavior: contain;
  }
  .focus-panel {
    width: min(465px, 100%);
    max-height: 100%;
    padding: 22px 24px 26px;
    overflow-y: auto;
    background: var(--cp-surface);
    border: 1px solid var(--cp-border);
    border-radius: 24px;
    box-shadow: var(--cp-shadow-lg);
    text-align: center;
    overflow-wrap: anywhere;
  }
  .focus-header, .focus-choices, .focus-actions, .focus-duration, .focus-link {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
  }
  .focus-header { justify-content: space-between; font-weight: 580; color: var(--cp-muted); }
  .focus-panel h2 { font-size: clamp(22px, 4vw, 28px); line-height: 1.2; letter-spacing: -.035em; margin: 18px 0 8px; }
  .focus-panel .hint { margin: 0; font-size: 13px; line-height: 1.5; }
  .focus-ring {
    width: min(240px, 36vh, 70%);
    aspect-ratio: 1;
    display: grid;
    place-items: stretch;
    border-radius: 50%;
    margin: 28px auto;
    padding: 9px;
    background: conic-gradient(var(--cp-accent) 0 var(--left,1turn),var(--cp-border) var(--left,1turn) 1turn);
    box-shadow: 0 0 0 7px var(--cp-accent-soft);
  }
  .focus-face {
    border-radius: 50%;
    display: grid;
    place-content: center;
    background: radial-gradient(closest-side,var(--cp-surface) 59%,var(--cp-accent-soft));
    gap: 2px;
    font-weight: 550;
    color: var(--cp-muted);
  }
  .focus-countdown {
    font-size: clamp(28px, min(7.6vh, 12vw), 54px);
    line-height: 1.2; font-weight: 635; color: var(--cp-text); font-variant-numeric: tabular-nums; letter-spacing: -.05em;
  }
  .focus-ring.finished { background: var(--cp-chart-2); box-shadow: 0 0 0 7px var(--cp-success-bg); }
  .focus-choices, .focus-actions { flex-wrap: wrap; margin: 18px auto 0; }
  .focus-alert {
    display: flex; justify-content: center; align-items: center;
    gap: 8px; margin: 14px auto 0; font-size: 13px; cursor: pointer; min-height: 32px;
  }
  .focus-alert input[type="checkbox"] { width: 17px; height: 17px; margin: 0; accent-color: var(--cp-accent); }
  .focus-duration { gap: 5px; font-size: 12px; color: var(--cp-muted); }
  .focus-duration input[type="number"] { width: 72px; margin: 0; min-height: 32px;
    color: var(--cp-text); background: var(--cp-surface);
    border: 1px solid var(--cp-input-border); border-radius: var(--cp-radius-sm);
    font: inherit; font-variant-numeric: tabular-nums; padding: 0 8px; }
  .focus-choices .control[aria-pressed="true"] { background: var(--cp-accent-soft); border-color: var(--cp-accent); color: var(--cp-accent-text); }
  .focus-actions .control { flex: 1; min-height: 42px; font-weight: 600; font-size: 14px; }
  .focus-panel .focus-note { margin: 16px auto 0; max-width: 38ch; font-size: 12px; }
  .focus-link { width: fit-content; margin: 16px auto 0; text-decoration: none; }
  .focus-link .ui-icon { width: 15px; }
  .detail-focus { margin: 14px 10px 10px 0; }
  .focus-chip {
    color: var(--cp-accent-text); background: var(--cp-accent-soft);
    border-color: var(--cp-accent-border); font-weight: 640; font-variant-numeric: tabular-nums;
  }
  .focus-chip.finished { color: var(--cp-success-text); background: var(--cp-success-bg); }
  @media (min-width: 971px) and (max-width: 1260px) {
    .controls:has(.focus-chip) .open-search :is(kbd,span) { display: none; }
    .header:has(.focus-chip) { gap: 8px; }
    .header:has(.focus-chip) .tabs { gap: 3px; }
  }
  @media (max-width: 540px) {
    .focus-panel { padding: 14px 14px 22px; }
    .focus-choices { gap: 6px; }
    .focus-choices .control { padding: 0 7px; }
    .focus-chip { padding: 0 6px; gap: 4px; }
    .controls .focus-chip .ui-icon { width: 14px; }
  }
  @media (max-width: 390px) {
    .header:has(.focus-chip) .identity h1 { display: none; }
  }
`;
