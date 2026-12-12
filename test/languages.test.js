import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import original from '../locales/zh.js';
import { languages, languagePath, interpolate } from '../src/languages.js';

test('all eight addresses are available as standalone HTML documents', async () => {
  assert.deepEqual(Object.keys(languages).map(languagePath),
    ['/', '/fz/', '/en/', '/ja/', '/ko/', '/de/', '/fr/', '/it/']);
  for (const [code, [tag]] of Object.entries(languages)) {
    const path = languagePath(code);
    const html = await readFile(new URL('..' + path + 'index.html', import.meta.url), 'utf8');
    const { default: t } = await import(`../locales/${code}.js`);
    assert.ok(html.includes(`<html lang="${tag}" data-locale="${code}">`));
    assert.ok(html.includes(`rel="canonical" href="https://bench.hachile.org${path}"`));
    assert.ok(html.includes(`<title>${t.title} | Hachile Bench</title>`));
    assert.doesNotMatch(html, /\{\{|https:\/\/(?:(?:home|site)\.)?hachile\.org\//);
    for (const [key, [lang, name]] of Object.entries(languages)) {
      assert.ok(html.includes(`href="${languagePath(key)}" lang="${lang}" hreflang="${lang}"${code === key ? ' aria-current="true"' : ''}>${name}</a>`));
    }
    assert.equal((html.match(/aria-current="true"/g) || []).length, 1);
    assert.ok(html.includes('src="/src/app.js'));
  }
});

test('translated messages cover all UI, test questions and dynamic parameters', async () => {
  for (const code of Object.keys(languages)) {
    const { default: t } = await import(`../locales/${code}.js`);
    assert.deepEqual(Object.keys(t).sort(), Object.keys(original).sort());
    for (const [key, msg] of Object.entries(t)) {
      assert.ok(msg.trim().length > 0, code + '.' + key);
      assert.doesNotMatch(msg, /[<>]/);
      for (const token of original[key].match(/\{\d+\}/g) || []) {
        if (key === 'intro' && token === '{1}') continue; // optional line break
        assert.ok(msg.includes(token), code + '.' + key);
      }
    }
    assert.ok(interpolate(t.correct, 7, 12).includes('7'));
    assert.ok(interpolate(t.correct, 7, 12).includes('12'));
    assert.equal(t.a1, ['zh','fz'].includes(code) ? '甲' : 'A');
    assert.equal(t.a10.split('/').length, 4);
    for (let n = 1; n <= 12; n++) assert.ok(t['w' + n]);
    if (!['zh', 'fz', 'ja'].includes(code)) {
      assert.doesNotMatch(Object.values(t).join('\n'), /\p{Script=Han}/u);
    }
  }
});
