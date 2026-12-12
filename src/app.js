import { t, bindLanguageMenu } from './i18n.js';
import { $, icon } from './common.js?v=lang1';
import { drawLandscape } from './landscape.js';
import { createBoard } from './board.js?v=lang1';
import { startLab } from './lab.js?v=lang1';

const routes = { leaderboard: t.title, compare: t.compare, lab: t.lab, method: t.method };

function themeButton() {
  const dark = document.documentElement.dataset.theme === 'dark';
  $('#theme').innerHTML = icon(dark ? 'sun' : 'moon');
  $('#theme').title = dark ? t.light : t.dark;
  $('#theme').setAttribute('aria-label', $('#theme').title);
  $('meta[name="theme-color"]').content = dark ? '#121628' : '#ffffff';
}
$('#theme').onclick = () => {
  const mode = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = mode;
  try { localStorage.setItem('bench-theme', mode); } catch {}
  themeButton();
  drawLandscape();
};
themeButton();

let languageHash = () => location.hash;
bindLanguageMenu(() => languageHash());

async function boot() {
  const response = await fetch('/data/livebench.json');
  if (!response.ok) throw new Error('Unable to load the public leaderboard snapshot');
  const data = await response.json();
  const { showBoard, switchHash } = createBoard(data);
  languageHash = switchHash;
  startLab();
  function route() {
    const [name, query] = location.hash.slice(1).split('?');
    const current = Object.hasOwn(routes, name) ? name : 'leaderboard';
    document.title = routes[current] + ' | Hachile Bench';
    if ($('#modal').open) $('#modal').close();
    for (const section of document.querySelectorAll('.view')) section.hidden = section.id !== current;
    for (const link of document.querySelectorAll('nav a')) {
      if (link.hash === '#' + current) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    showBoard(current, new URLSearchParams(query), name === 'stars');
    if (name !== 'main') window.scrollTo(0, 0);
  }
  route();
  window.addEventListener('hashchange', route);
}

boot().catch(error => {
  console.error(error);
  $('#ranking-table').innerHTML = `<div class="empty"><h3>${t.loadError}</h3><p>${t.checkNetwork}</p><button class="control">${t.reload}</button></div>`;
  $('#ranking-table button').onclick = () => location.reload();
});
