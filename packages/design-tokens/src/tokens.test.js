const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { tokens, palette, typography, semantic } = require('./tokens.js');

test('keeps legacy palette exports while adding semantic roles', () => {
  assert.deepEqual(palette, {
    cream: '#fcf7f1',
    sand: '#eadfce',
    paper: '#fffdf9',
    terracotta: '#c96f4a',
    clay: '#8b4326',
    saffron: '#d6a43a',
    olive: '#6f7c4b',
    ink: '#241815',
    smoke: '#6f5a4d',
    caramel: '#c96f4a',
    berry: '#8b4326',
  });
  assert.deepEqual(tokens.semantic, {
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
  assert.deepEqual(semantic, tokens.semantic);
  assert.equal(typography.display, tokens.typography.display);
  assert.equal(typography.displayLegacy, tokens.typography.displayLegacy);
  assert.equal(typography.body, tokens.typography.body);
  assert.match(tokens.typography.display, /Newsreader/);
  assert.match(tokens.typography.body, /Manrope/);
  assert.match(tokens.typography.displayLegacy, /Fraunces/);
});

test('css token source publishes the approved font contract', () => {
  const css = fs.readFileSync(path.join(__dirname, 'index.css'), 'utf8');
  assert.match(css, /--khalty-font-display:\s*"Newsreader", "Fraunces", "Georgia", serif;/);
  assert.match(css, /--khalty-font-body:\s*"Manrope", "Avenir Next", "Segoe UI", sans-serif;/);
  assert.match(css, /--khalty-color-caramel:\s*var\(--khalty-color-terracotta\);/);
  assert.match(css, /--khalty-color-berry:\s*var\(--khalty-color-clay\);/);
  assert.match(css, /--khalty-color-border-soft:\s*#dccdbc;/);
  assert.match(css, /--khalty-color-border-strong:\s*#bfa38c;/);
  assert.match(css, /--khalty-color-danger:\s*#a94e32;/);
  assert.match(css, /--khalty-color-focus-ring:\s*#c96f4a;/);
  assert.match(css, /--khalty-surface-app:\s*var\(--khalty-color-cream\);/);
  assert.match(css, /--khalty-surface-muted:\s*var\(--khalty-color-sand\);/);
  assert.match(css, /--khalty-surface-card:\s*var\(--khalty-color-paper\);/);
  assert.match(css, /--khalty-text-default:\s*var\(--khalty-color-ink\);/);
  assert.match(css, /--khalty-text-muted:\s*var\(--khalty-color-smoke\);/);
  assert.match(css, /--khalty-accent-consumer:\s*var\(--khalty-color-terracotta\);/);
  assert.match(css, /--khalty-accent-kitchen:\s*var\(--khalty-color-clay\);/);
});
