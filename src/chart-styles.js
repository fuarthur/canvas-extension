export const chartStyles = `
  .line-chart {
    container: chart / inline-size;
    min-width: 0;
    margin: 10px 0;
    padding: 16px 16px 10px;
    border: 1px solid var(--cp-border);
    border-radius: var(--cp-radius);
    background: var(--cp-surface);
    color: var(--cp-text);
    font-size: 12px;
    font-variant-numeric: tabular-nums;
  }

  .chart-plot {
    container-type: inline-size;
    padding: 12px 20px 36px 40px;
    border-radius: var(--cp-radius-sm);
    user-select: none;
  }
  .chart-canvas {
    display: block;
    width: 100%;
    height: clamp(132px, 17cqi, 210px);
    overflow: visible;
  }
  .chart-canvas text { fill: var(--cp-chart-label); font-size: 11.5px; }
  .chart-grid { stroke: var(--cp-border); }
  .chart-guide { stroke: var(--cp-accent); stroke-dasharray: 4 3; opacity: .6; visibility: hidden; }
  .inspecting .chart-guide { visibility: visible; }
  .chart-canvas circle {
    r: clamp(1.5px, 40cqi / var(--intervals), 3.75px);
    stroke: var(--cp-surface);
    stroke-width: clamp(0px, 20cqi / var(--intervals), 1.5px);
  }
  .chart-canvas .inspecting circle { r: 5px; stroke-width: 1.5; }
  .chart-canvas .selected circle {
    r: 5px;
    paint-order: stroke fill;
    stroke: var(--cp-accent-soft);
    stroke-width: 9;
  }
  .chart-canvas .selected text, .chart-canvas .inspecting text { fill: var(--cp-text); font-weight: 650; }
  .chart-plot.selectable [data-chart-index]:has(circle) { cursor: pointer; }
  @container chart (max-width: 660px) { .chart-tick-wide { display: none; } }
  @container chart (max-width: 420px) { .chart-tick-medium { display: none; } }
  @container chart (max-width: 220px) { .chart-tick-middle { display: none; } }

  .chart-legend, .chart-legend > div {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px 16px;
  }
  .chart-legend {
    padding: 9px 0;
    border-top: 1px solid var(--cp-border-subtle);
    line-height: 1.5;
  }
  .chart-legend time, .chart-legend strong { font-weight: 630; }
  .chart-legend > div { gap: 4px 7px; min-width: 0; }
  .chart-legend span {
    border-inline-start: 3px solid var(--series-color);
    padding-inline-start: 7px;
    line-height: 1.2;
    color: var(--cp-chart-label);
    overflow-wrap: anywhere;
  }

  .chart-data { overflow-x: auto; }
  .chart-data > summary {
    cursor: pointer;
    color: var(--cp-accent-text);
    width: fit-content;
    padding: 4px 0;
  }
  .chart-data > summary:focus-visible { outline-offset: -2px; }
  .chart-data table { width: 100%; border-collapse: collapse; margin-top: 8px; }
  .chart-data th, .chart-data td {
    text-align: left;
    padding: 7px 8px;
    border-bottom: 1px solid var(--cp-border-subtle);
  }
  .chart-data th { color: var(--cp-chart-label); font-weight: 550; overflow-wrap: anywhere; }
  .chart-data th[scope="row"], .chart-data td { white-space: nowrap; }
  .chart-data tr:focus-within, .chart-data tbody tr:hover { background: var(--cp-raised); }
`;
