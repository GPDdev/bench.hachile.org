import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { languages, languagePath, interpolate } from '../src/languages.js';

const root = new URL('../', import.meta.url);
const base = 'https://bench.hachile.org';
const template = await readFile(new URL('src/shell.html', root), 'utf8');
const codes = Object.keys(languages);
const canonical = code => base + languagePath(code);
const alternates = codes.map(code =>
  `<link rel="alternate" hreflang="${languages[code][0]}" href="${canonical(code)}">`
).concat(`<link rel="alternate" hreflang="x-default" href="${base}/">`).join('\n  ');
const external = (url, text) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${text}</a>`;
const license = external('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0');
const source = external('https://livebench.ai/', 'LiveBench 2.0<svg aria-hidden="true" class="ico"><use href="/assets/icons.svg#arrow-up-right"/></svg>');

for (const lang of codes) {
  const { default: t } = await import(`../locales/${lang}.js`);
  const [locale, native] = languages[lang];
  const choices = codes.map(code => {
    const [tag, name] = languages[code];
    const active = code === lang ? ' aria-current="true"' : '';
    return `<a href="${languagePath(code)}" lang="${tag}" hreflang="${tag}"${active}>${name}</a>`;
  }).join('\n            ');
  const values = {
    ...t, lang, locale, native, choices, alternates, canonical: canonical(lang),
    intro: interpolate(t.intro, source, '<br class="phone-break">'),
    description: interpolate(t.intro, 'LiveBench 2.0', ''),
    attribution: interpolate(t.attribution, external('https://livebench.ai/', 'LiveBench'), license),
  };
  const html = template.replaceAll('\r\n', '\n').replace(/\{\{(\w+)\}\}/g, (_, key) => {
    if (!Object.hasOwn(values, key)) throw new Error(`Missing ${lang}.${key}`);
    return values[key];
  });
  const folder = new URL(languagePath(lang).slice(1), root);
  await mkdir(folder, { recursive: true });
  await writeFile(new URL('index.html', folder), html);
}
