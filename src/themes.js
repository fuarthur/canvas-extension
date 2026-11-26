export const themeOptions = [['light', 'Default light'], ['dark', 'Dark mode'], ['forest', 'Forest'], ['warm', 'Warm'], ['system', 'Follow system'], ['custom', 'Custom colors']];

const bases = {
  light: { base: 'light', accent: '#234a7d', background: '#f7f8fa', surface: '#ffffff', text: '#161b22' },
  dark: { base: 'dark', accent: '#91b8f4', background: '#111827', surface: '#1c2636', text: '#e8edf5' },
  forest: { base: 'light', accent: '#1f5c45', background: '#f2f6f3', surface: '#fbfdfb', text: '#182b22' },
  warm: { base: 'light', accent: '#8c4b23', background: '#f8f4ee', surface: '#fffcf8', text: '#2c2019' }
};

export const defaultCustomColors = (base = 'light') => ({ ...bases[base === 'dark' ? 'dark' : 'light'] });
export const defaultTheme = () => ({ preset: 'light', custom: defaultCustomColors() });
export const validColor = value => typeof value === 'string' && /^#[\da-f]{6}$/i.test(value);
export function validTheme(value) {
  return Boolean(value && themeOptions.some(([id]) => id === value.preset) &&
    ['light', 'dark'].includes(value.custom?.base) &&
    ['accent', 'background', 'surface', 'text'].every(key => validColor(value.custom[key])));
}
export function normalizeTheme(value) {
  if (!validTheme(value)) return defaultTheme();
  return { preset: value.preset, custom: { base: value.custom.base, ...Object.fromEntries(
    ['accent', 'background', 'surface', 'text'].map(key => [key, value.custom[key].toLowerCase()])) } };
}

const rgb = color => [1, 3, 5].map(index => parseInt(color.slice(index, index + 2), 16));
function mix(a, b, amount) {
  const left = rgb(a), right = rgb(b);
  return '#' + left.map((v, i) => Math.round(v + (right[i] - v) * amount).toString(16).padStart(2, '0')).join('');
}
function luminance(color) {
  const values = rgb(color).map(v => { const c = v / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
  return values[0] * .2126 + values[1] * .7152 + values[2] * .0722;
}
export function contrastRatio(a, b) {
  const values = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (values[0] + .05) / (values[1] + .05);
}
const onColor = color => contrastRatio(color, '#ffffff') >= contrastRatio(color, '#000000') ? '#ffffff' : '#000000';
function readable(color, background, minimum = 4.5) {
  if (contrastRatio(color, background) >= minimum) return color;
  const target = onColor(background);
  for (let amount = .1; amount <= 1; amount += .1) {
    const candidate = mix(color, target, Math.min(amount, 1));
    if (contrastRatio(candidate, background) >= minimum) return candidate;
  }
  return target;
}
export const readableColor = readable;

export function themePalette(value, systemDark = false) {
  const theme = normalizeTheme(value);
  const preset = theme.preset === 'system' ? (systemDark ? 'dark' : 'light') : theme.preset;
  const colors = preset === 'custom' ? theme.custom : bases[preset];
  const { accent, background, surface, text } = colors;
  const dark = colors.base === 'dark';
  const accentText = contrastRatio(accent, surface) >= 4.5 ? accent : text;
  const mutedCandidate = mix(text, surface, dark ? .30 : .36);
  const mutedOnSurface = readable(mutedCandidate, surface, 4.5);
  const palette = {
    bg: background,
    surface,
    text,
    accent,
    'on-accent': onColor(accent),
    'accent-hover': mix(accent, onColor(accent) === '#ffffff' ? '#000000' : '#ffffff', .12),
    'accent-text': accentText,
    'accent-soft': mix(surface, accent, dark ? .18 : .09),
    'accent-border': mix(surface, accent, dark ? .42 : .26),
    raised: mix(surface, text, dark ? .06 : .03),
    hover: mix(surface, text, dark ? .09 : .045),
    muted: readable(mutedOnSurface, background, 4.5),
    border: mix(surface, text, dark ? .14 : .10),
    'border-subtle': mix(surface, text, dark ? .08 : .055),
    'input-border': mix(surface, text, dark ? .26 : .19),
    'completed-bg': dark ? '#1d2d27' : '#eef4f1',
    'completed-text': dark ? '#a7ccb9' : '#2c4f3e',
    'completed-border': dark ? '#4c7563' : '#a8c7b8',
    'assignment-bg': dark ? '#252c44' : '#edf2fa',
    'assignment-text': dark ? '#c9daf8' : '#243c63',
    'assignment-accent': dark ? '#7fa5e6' : '#4a6fa5',
    'success-bg': dark ? '#183328' : '#e7f4ed',
    'success-text': dark ? '#8cd8b1' : '#1b5e3c',
    'warning-bg': dark ? '#382c17' : '#fdf4df',
    'warning-text': dark ? '#f0c97a' : '#7a4b00',
    'warning-border': dark ? '#b68c3e' : '#d4a348',
    'error-bg': dark ? '#3d1f24' : '#fcebec',
    'error-text': dark ? '#fda8ad' : '#9c262c',
    'error-border': dark ? '#c76b70' : '#d16b6f',
    'chart-1': preset === 'custom' ? accent : (dark ? '#91b8f4' : '#2b588e'),
    'chart-2': dark ? '#6fd4be' : '#1b7a6b',
    'chart-3': dark ? '#eab96d' : '#9a6318',
    'chart-4': dark ? '#e88eb2' : '#a93965',
    backdrop: dark ? 'rgba(6, 9, 15, .72)' : 'rgba(15, 23, 36, .42)',
    'shadow-sm': dark ? '0 1px 2px rgba(0, 0, 0, .35)' : '0 1px 2px rgba(15, 23, 42, .05)',
    'shadow-md': dark ? '0 10px 28px rgba(0, 0, 0, .48)' : '0 8px 24px rgba(15, 23, 42, .10)',
    'shadow-lg': dark ? '0 24px 64px rgba(0, 0, 0, .62)' : '0 24px 64px rgba(15, 23, 42, .18)'
  };
  palette['assignment-subtle-bg'] = mix(surface, palette['assignment-bg'], .62);
  palette['assignment-subtle-text'] = readable(palette['assignment-text'], palette['assignment-subtle-bg']);
  for (const kind of ['success', 'warning', 'error']) {
    palette[`${kind}-message`] = readable(palette[`${kind}-text`], surface);
    palette[`${kind}-on-bg`] = readable(palette[`${kind}-text`], background);
  }
  palette['preview-error'] = readable(palette['error-text'], palette['success-bg']);
  palette['chart-label'] = readable(palette.muted, background);
  for (let index = 1; index <= 4; index++) palette[`chart-${index}`] = readable(palette[`chart-${index}`], background, 3);
  return { scheme: colors.base, variables: palette };
}

export function applyTheme(host, theme, systemDark = false) {
  const normalized = normalizeTheme(theme), palette = themePalette(normalized, systemDark);
  host.dataset.theme = normalized.preset;
  host.style.colorScheme = palette.scheme;
  for (const [key, value] of Object.entries(palette.variables)) host.style.setProperty(`--cp-${key}`, value);
}
