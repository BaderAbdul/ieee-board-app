import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import ts from 'typescript';

const source = fs.readFileSync(new URL('../src/lib/theme.ts', import.meta.url), 'utf8');
function environment({ stored = null, deviceDark = false, storageBlocked = false } = {}) {
  const classes = new Set();
  const values = new Map(stored ? [['ieee-board-theme', stored]] : []);
  const context = {
    exports: {}, Event,
    document: { documentElement: { classList: { toggle(name, on) { if (on) classes.add(name); else classes.delete(name); } }, style: {} } },
    window: { matchMedia: () => ({ matches: deviceDark }), dispatchEvent() {} },
    localStorage: {
      getItem(key) { if (storageBlocked) throw new Error('blocked'); return values.get(key) ?? null; },
      setItem(key, value) { if (storageBlocked) throw new Error('blocked'); values.set(key, value); },
    },
  };
  vm.createContext(context);
  vm.runInContext(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, context);
  vm.runInContext(context.exports.themeBootstrap, context);
  return { context, classes, values, api: context.exports };
}

test('first paint follows explicit preference before device appearance', () => {
  for (const [stored, deviceDark, expected] of [[null, true, true], [null, false, false], ['dark', false, true], ['light', true, false], ['invalid', true, true]]) {
    const { context, classes } = environment({ stored, deviceDark });
    assert.equal(classes.has('dark'), expected);
    assert.equal(context.document.documentElement.style.colorScheme, expected ? 'dark' : 'light');
  }
});
test('theme changes persist and are restored after reload', () => {
  const { api, values, classes } = environment();
  api.setTheme('dark');
  assert.equal(values.get('ieee-board-theme'), 'dark');
  assert.equal(classes.has('dark'), true);
  api.setTheme('light');
  assert.equal(classes.has('dark'), false);
  assert.equal(environment({ stored: values.get('ieee-board-theme'), deviceDark: true }).classes.has('dark'), false);
});
test('blocked storage still supports first paint and session toggling', () => {
  const { api, classes } = environment({ storageBlocked: true, deviceDark: true });
  assert.equal(classes.has('dark'), true);
  api.setTheme('light');
  api.syncTheme();
  assert.equal(classes.has('dark'), false);
});
test('device changes and cross-tab settings are respected', () => {
  const { api, context, classes, values } = environment();
  context.window.matchMedia = () => ({ matches: true });
  api.syncTheme();
  assert.equal(classes.has('dark'), true);
  api.setTheme('light');
  api.syncTheme();
  assert.equal(classes.has('dark'), false);
  values.set('ieee-board-theme', 'dark');
  api.syncTheme(true);
  assert.equal(classes.has('dark'), true);
});

test('dark neutral text and department badges meet normal-text contrast', () => {
  const rgb = hex => hex.match(/[a-f\d]{2}/gi).map(value => parseInt(value, 16) / 255);
  const luminance = hex => rgb(hex).map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4).reduce((sum, value, i) => sum + value * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a, b) => (Math.max(luminance(a), luminance(b)) + 0.05) / (Math.min(luminance(a), luminance(b)) + 0.05);
  for (const text of ['#f1f5f9', '#e2e8f0', '#cbd5e1', '#b4c2d5', '#a1b2c8', '#96a8c0', '#85ceff']) {
    for (const surface of ['#0b1220', '#152033', '#1c2b42', '#2b3d56']) assert.ok(ratio(text, surface) >= 4.5, `${text} on ${surface}`);
  }
  assert.ok(ratio('#ffffff', '#00629b') >= 4.5);
  const css = fs.readFileSync(new URL('../src/app/globals.css', import.meta.url), 'utf8');
  const badgeColors = [...css.matchAll(/--department-([a-z]+)-bg: (#[a-f\d]+);\s*--department-\1-text: (#[a-f\d]+);/g)];
  assert.equal(badgeColors.length, 7);
  for (const [, family, background, color] of badgeColors) assert.ok(ratio(color, background) >= 4.5, family);
});
