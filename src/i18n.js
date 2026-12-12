import { languages, interpolate } from './languages.js';

const code = globalThis.document?.documentElement.dataset.locale;
export const lang = Object.hasOwn(languages, code) ? code : 'zh';
export const locale = languages[lang][0];
export const { default: t } = await import(`../locales/${lang}.js`);
export const tr = (key, ...values) => interpolate(t[key], ...values);

export function bindLanguageMenu(currentHash) {
  const menu = document.querySelector('#languages');
  const links = menu.querySelectorAll('a');
  function refresh() {
    const hash = currentHash();
    for (const link of links) link.setAttribute('href', link.pathname + hash);
  }
  menu.addEventListener('toggle', () => { if (menu.open) refresh(); });
  menu.querySelector('summary').addEventListener('click', refresh);
  menu.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });
  document.addEventListener('click', event => {
    if (!menu.contains(event.target) || event.target.closest('a')) menu.open = false;
  });
  menu.addEventListener('focusout', event => {
    if (event.relatedTarget && !menu.contains(event.relatedTarget)) menu.open = false;
  });
  window.addEventListener('hashchange', refresh);
  refresh();
}
