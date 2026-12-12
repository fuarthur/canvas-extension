export const detailStyles = `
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
`;
