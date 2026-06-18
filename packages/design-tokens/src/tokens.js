const khaltyBasePalette = Object.freeze({
  cream: '#fcf7f1',
  sand: '#eadfce',
  paper: '#fffdf9',
  terracotta: '#c96f4a',
  clay: '#8b4326',
  saffron: '#d6a43a',
  olive: '#6f7c4b',
  ink: '#241815',
  smoke: '#6f5a4d',
});

const khaltyPalette = Object.freeze({
  ...khaltyBasePalette,
  caramel: khaltyBasePalette.terracotta,
  berry: khaltyBasePalette.clay,
});

const khaltyTypography = Object.freeze({
  display: '"Newsreader", "Fraunces", "Georgia", serif',
  displayLegacy: '"Fraunces", "Georgia", serif',
  body: '"Manrope", "Avenir Next", "Segoe UI", sans-serif',
  mono: '"SFMono-Regular", "SF Mono", "Consolas", monospace',
});

const khaltySemantic = Object.freeze({
  surfaceApp: 'var(--khalty-surface-app)',
  surfaceMuted: 'var(--khalty-surface-muted)',
  surfaceCard: 'var(--khalty-surface-card)',
  surfaceEmphasis: 'var(--khalty-surface-emphasis)',
  textDefault: 'var(--khalty-text-default)',
  textMuted: 'var(--khalty-text-muted)',
  borderSoft: 'var(--khalty-border-soft)',
  borderStrong: 'var(--khalty-border-strong)',
  accentConsumer: 'var(--khalty-accent-consumer)',
  accentKitchen: 'var(--khalty-accent-kitchen)',
  focusRing: 'var(--khalty-focus-ring)',
});

const khaltySpacing = Object.freeze({
  '0': '0',
  '1': '0.25rem',
  '2': '0.5rem',
  '3': '0.75rem',
  '4': '1rem',
  '5': '1.25rem',
  '6': '1.5rem',
  '8': '2rem',
  '10': '2.5rem',
  '12': '3rem',
  '16': '4rem',
});

const khaltyRadii = Object.freeze({
  sm: '0.375rem',
  md: '0.75rem',
  lg: '1.25rem',
  xl: '1.75rem',
  pill: '9999px',
});

const khaltyStatusColors = Object.freeze({
  success: '#6f7c4b',
  warning: '#d6a43a',
  danger: '#a94e32',
  info: '#c96f4a',
});

const khaltyDesignTokens = Object.freeze({
  palette: khaltyPalette,
  typography: khaltyTypography,
  semantic: khaltySemantic,
  spacing: khaltySpacing,
  radii: khaltyRadii,
  statusColors: khaltyStatusColors,
});

module.exports = {
  khaltyPalette,
  palette: khaltyPalette,
  khaltyTypography,
  typography: khaltyTypography,
  khaltySemantic,
  semantic: khaltySemantic,
  khaltySpacing,
  spacing: khaltySpacing,
  khaltyRadii,
  radii: khaltyRadii,
  khaltyStatusColors,
  statusColors: khaltyStatusColors,
  khaltyDesignTokens,
  tokens: khaltyDesignTokens,
};
