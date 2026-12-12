import {setLabel, translate} from './i18n.js';
import {ui, formatMinutes} from './ui.js';

function dailyRows(series, metric) {
  const byDate = new Map();
  for (const [column, {points}] of series.entries()) {
    for (const point of points) {
      if (!byDate.has(point.day)) byDate.set(point.day, Array(series.length).fill(null));
      const amount = point[metric];
      if (!Number.isFinite(amount)) continue;
      byDate.get(point.day)[column] = metric === 'tasks'
        ? {value: amount, label: amount === 1 ? '1 task' : `${amount} tasks`}
        : {value: amount / 60, label: formatMinutes(amount)};
    }
  }
  return [...byDate.keys()].sort().map((day, index) => {
    const cells = byDate.get(day);
    const x = byDate.size === 1 ? 50 : index * 100 / (byDate.size - 1);
    return {day, cells, x, hasData: cells.some(Boolean)};
  });
}

function draw(parent, tag, attributes, text) {
  const node = parent.ownerDocument.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  if (text != null) node.textContent = text;
  parent.append(node);
  return node;
}

function plotDays(plot, rows, columns, metric, title) {
  const canvas = draw(plot, 'svg', {role: 'img', class: 'chart-canvas'});
  canvas.style.setProperty('--intervals', Math.max(1, rows.length - 1));
  setLabel(canvas, title);
  const svg = draw(canvas, 'g', {'aria-hidden': 'true'});
  const peak = rows.reduce((max, row) => Math.max(max, ...row.cells.map(cell => cell?.value ?? 0)), 1);
  const step = metric === 'tasks' ? Math.ceil(peak / 4) : Math.ceil(peak) / 4;
  const top = Math.ceil(peak / step) * step;
  const y = value => 100 - value * 100 / top;
  for (let value = 0; value <= top; value += step) {
    const height = `${y(value)}%`;
    draw(svg, 'line', {class: 'chart-grid', x2: '100%', y1: height, y2: height, 'stroke-dasharray': value ? '3 4' : 'none'});
    draw(svg, 'text', {x: -10, y: height, dy: '.35em', 'text-anchor': 'end'}, value);
  }

  const lines = draw(svg, 'svg', {viewBox: '0 0 100 100', preserveAspectRatio: 'none', overflow: 'visible'});
  columns.forEach(({color}, column) => {
    let segment = '', start, end;
    const finish = () => {
      if (!segment) return;
      if (columns.length === 1) {
        draw(lines, 'path', {d: `${segment} L${end} 100 L${start} 100 Z`, fill: color, 'fill-opacity': '.08'});
      }
      draw(lines, 'path', {d: segment, fill: 'none', stroke: color, 'stroke-width': 2.25,
        'stroke-linejoin': 'round', 'vector-effect': 'non-scaling-stroke'});
      segment = '';
    };
    for (const {x, cells} of rows) {
      const cell = cells[column];
      if (!cell) { finish(); continue; }
      if (!segment) start = x;
      segment += `${segment ? 'L' : 'M'}${x} ${y(cell.value)} `;
      end = x;
    }
    finish();
  });

  const ticks = new Map();
  const count = Math.min(rows.length - 1, 8);
  for (let i = 0; i <= count; i++) {
    let tier = 'wide';
    if (i === 0 || i === count) tier = 'edge';
    else if (i === Math.round(count / 2)) tier = 'middle';
    else if (i === Math.round(count / 4) || i === Math.round(count * 3 / 4)) tier = 'medium';
    ticks.set(Math.round(i * (rows.length - 1) / (count || 1)), tier);
  }
  return rows.map(({day, x, cells}, index) => {
    const group = draw(svg, 'g', {'data-chart-index': index});
    const from = index ? (rows[index - 1].x + x) / 2 : 0;
    const to = rows[index + 1] ? (rows[index + 1].x + x) / 2 : 100;
    draw(group, 'rect', {x: `${from}%`, y: '-7%', width: `${to - from}%`, height: '120%', fill: 'transparent'});
    draw(group, 'line', {class: 'chart-guide', x1: `${x}%`, x2: `${x}%`, y2: '100%'});
    if (ticks.has(index)) {
      draw(group, 'text', {class: `chart-tick-${ticks.get(index)}`, x: `${x}%`, y: '100%', dy: 22,
        'text-anchor': 'middle'}, day.slice(5).replace('-', '/'));
    }
    cells.forEach((cell, column) => {
      if (!cell) return;
      const {name, color} = columns[column];
      draw(group, 'circle', {
        role: 'img', cx: `${x}%`, cy: `${y(cell.value)}%`, r: 3.75, fill: color, 'data-chart-day': day,
        'aria-label': `${name}, ${day}: ${translate(svg.ownerDocument, cell.label)}`
      });
    });
    return group;
  });
}

function dailyTable(document, rows, columns, choose) {
  const {el, button} = ui(document);
  const details = el('details', 'chart-data');
  details.append(el('summary', '', 'View daily data'));
  const table = el('table');
  const header = table.createTHead().insertRow();
  header.append(el('th', '', 'Date'), ...columns.map(({name}) => el('th', '', name, true)));
  const body = table.createTBody();
  rows.forEach(({day, cells, hasData}, index) => {
    const row = body.insertRow();
    const date = el('th');
    date.scope = 'row';
    date.append(choose && hasData ? button(`View ${day}`, () => choose(index), 'text-button', day) : day);
    row.append(date, ...cells.map(cell => el('td', '', cell?.label ?? 'No data')));
  });
  details.append(table);
  return details;
}

export function renderLineChart({document, series, metric = 'tasks', selectedDay, onSelectDay}) {
  const {el, button} = ui(document);
  const chart = el('section', 'line-chart');
  const rows = dailyRows(series, metric);
  if (!rows.some(row => row.hasData)) {
    chart.append(el('p', 'hint', 'No data'));
    return chart;
  }

  const title = metric === 'tasks' ? 'Daily task count' : 'Daily estimated hours';
  const legend = el('div', 'chart-legend');
  const date = el('time');
  legend.append(date);
  const columns = series.map((item, index) => {
    const name = item.localizeName ? translate(document, item.name) : item.name;
    const color = item.colorRole ? `var(--cp-chart-${item.colorRole})` : item.color || `var(--cp-chart-${index % 4 + 1})`;
    const entry = el('div');
    const value = el('strong');
    entry.style.setProperty('--series-color', color);
    entry.append(el('span', '', name, true), value);
    legend.append(entry);
    return {name, color, value};
  });

  const plot = el('div', 'chart-plot');
  const groups = plotDays(plot, rows, columns, metric, title);
  const slider = rows.length > 1;
  if (slider) {
    plot.tabIndex = 0;
    plot.setAttribute('role', 'slider');
    setLabel(plot, title);
    plot.setAttribute('aria-valuemin', '1');
    plot.setAttribute('aria-valuemax', rows.length);
  }

  let selected = rows.findIndex(row => row.day === selectedDay);
  let cursor = selected < 0 ? rows.findIndex(row => row.hasData) : selected;
  let visible;
  const inspect = index => {
    if (index === visible) return;
    groups[visible]?.classList.remove('inspecting');
    visible = index;
    groups[index].classList.add('inspecting');
    const {day, cells} = rows[index];
    date.dateTime = date.textContent = day;
    const labels = columns.map(({name, value}, column) => {
      value.textContent = translate(document, cells[column]?.label ?? 'No data');
      return `${name}: ${value.textContent}`;
    });
    if (slider) {
      plot.setAttribute('aria-valuenow', index + 1);
      plot.setAttribute('aria-valuetext', [day, ...labels].join(', '));
      if (onSelectDay && rows[index].hasData) {
        plot.setAttribute('aria-description', translate(document, 'Use arrow keys to explore dates. Press Enter to open a day.'));
      } else {
        plot.removeAttribute('aria-description');
      }
    }
  };
  const choose = onSelectDay && (index => {
    if (!rows[index].hasData) return;
    groups[selected]?.classList.remove('selected');
    selected = cursor = index;
    groups[index].classList.add('selected');
    inspect(index);
    onSelectDay(rows[index].day);
  });
  groups[selected]?.classList.add('selected');
  inspect(cursor);

  if (!slider && choose) {
    const open = button(`View ${rows[0].day}`, () => choose(0), 'text-button');
    open.replaceChildren(date);
    legend.prepend(open);
  }
  const eventIndex = event => {
    const group = event.target.closest('[data-chart-index]');
    return group && Number(group.dataset.chartIndex);
  };
  plot.addEventListener('pointerover', event => {
    const index = eventIndex(event);
    if (index == null) return;
    if (event.pointerType === 'touch') cursor = index;
    inspect(index);
  });
  plot.addEventListener('pointerleave', () => inspect(cursor));
  if (choose) {
    plot.classList.add('selectable');
    plot.addEventListener('click', event => {
      const index = eventIndex(event);
      if (index != null) choose(index);
    }, true);
  }
  plot.addEventListener('keydown', event => {
    const index = eventIndex(event) ?? visible;
    const next = {ArrowRight: index + 1, ArrowUp: index + 1, ArrowLeft: index - 1, ArrowDown: index - 1, Home: 0, End: rows.length - 1};
    if (slider && Object.hasOwn(next, event.key)) {
      event.preventDefault();
      cursor = Math.max(0, Math.min(rows.length - 1, next[event.key]));
      inspect(cursor);
    } else if (choose && rows[index].hasData && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      choose(index);
    }
  });
  chart.append(plot, legend, dailyTable(document, rows, columns, choose));
  return chart;
}
