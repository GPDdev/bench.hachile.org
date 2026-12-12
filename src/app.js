import { $, icon } from './common.js';
import { drawLandscape } from './landscape.js';
import { createBoard } from './board.js?v=ug1';
import { startLab } from './lab.js';

const routes = { leaderboard: '大模型能力排行榜', compare: '模型对比', lab: '评测实验室', method: '评测说明' };

function themeButton() {
  const dark = document.documentElement.dataset.theme === 'dark';
  $('#theme').innerHTML = icon(dark ? 'sun' : 'moon');
  $('#theme').title = dark ? '切换到浅色模式' : '切换到深色模式';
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

async function boot() {
  const response = await fetch('./data/livebench.json');
  if (!response.ok) throw new Error('Unable to load the public leaderboard snapshot');
  const data = await response.json();
  const showBoard = createBoard(data);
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
  $('#ranking-table').innerHTML = '<div class="empty"><h3>数据加载失败</h3><p>请检查网络后重试。</p><button class="control">重新加载</button></div>';
  $('#ranking-table button').onclick = () => location.reload();
});
