import { $, copy, escapeText, icon, identity, logo, notify, openDialog, readList } from './common.js';
import { mountUniGun } from '../unigun.js';
import { csvFor, dimensions, filterModels, format, keys, label, parseWeights, rankModels } from './score.js';
import { drawLandscape } from './landscape.js';
import { renderComparison, renderMethod } from './compare.js?v=ug1';

const pageSize = 15;
const storageKey = 'hachile-bench-stars-v1';
const maxSelection = 4;

function rankBadge(rank) {
  if (rank > 3) return `<span class="position">${rank}</span>`;
  return `<span class="medal medal-${rank}">${rank}</span>`;
}

function scoreBar(value) {
  return `<div class="score-bar"><b>${format(value)}</b><span><i style="width:${value}%"></i></span></div>`;
}

export function createBoard(data) {
  const { models, release } = data;
  const providers = [...new Set(models.map(m => m.org))].sort((a, b) => a.localeCompare(b));
  const byId = new Map(models.map(m => [m.id, m]));
  const state = {
    query: '', scope: 'all', orgs: new Set(), stars: null, metric: 'overall',
    ascending: false, weights: null, page: 1,
  };
  let selection = [];
  let rows = [];
  const modal = $('#modal');
  const best = Object.fromEntries(keys.map(key => [key, Math.max(...models.map(model => model.scores[key]))]));
  const sourceName = () => state.weights ? '自定义分' : label.overall;
  const account = mountUniGun({
    site: 'bench', root: $('#unigun'), lang: document.documentElement.dataset.locale || 'zh',
    read: () => readList(storageKey),
    write: ids => localStorage.setItem(storageKey, JSON.stringify(ids)),
    valid: id => byId.has(id),
    onChange(ids) {
      const initial = !state.stars;
      state.stars = ids;
      if (initial || $('#leaderboard').hidden) return;
      const star = $('#star-action');
      if (modal.open && star) star.innerHTML = starLabel(star.dataset.model);
      render();
    },
  });

  const facts = [
    ['boxes', models.length, '个模型'], ['building-2', providers.length, '家机构'],
    ['layers', keys.length, '项能力'], ['calendar-days', release, ''],
  ];
  $('#facts').innerHTML = facts.map(([symbol, value, unit]) =>
    `<span title="${unit || 'LiveBench 评测版本'}">${icon(symbol)}<b>${value}</b>${unit}</span>`).join('');
  const landscape = new ResizeObserver(drawLandscape);
  landscape.observe($('#landscape'));

  function filterChips() {
    const chips = [];
    if (state.weights) {
      chips.push(`<button data-clear="weights">自定义权重 ${icon('x')}</button>`);
    }
    for (const org of state.orgs) {
      chips.push(`<button data-org="${org}">${org} ${icon('x')}</button>`);
    }
    if (state.query || state.orgs.size || state.scope !== 'all') {
      chips.push(`<span>匹配 ${rows.length} 个模型</span><button class="text-button" data-clear="filter">清除筛选</button>`);
    }
    const target = $('#filters');
    target.hidden = chips.length === 0;
    target.innerHTML = chips.join('');
    $('#filter').classList.toggle('active', state.orgs.size > 0);
    $('#weight').classList.toggle('active', !!state.weights);
    $('#download').disabled = !rows.length;
    for (const button of document.querySelectorAll('[data-scope]')) {
      button.setAttribute('aria-pressed', button.dataset.scope === state.scope);
    }
  }

  function headCell(key, text) {
    const sorted = key === state.metric;
    const order = sorted ? (state.ascending ? 'ascending' : 'descending') : 'none';
    const symbol = !sorted ? 'chevrons-up-down' : state.ascending ? 'arrow-up' : 'arrow-down';
    return `<th scope="col" class="number ${key} ${sorted ? 'sorted' : ''}" aria-sort="${order}">
      <button data-sort="${key}">${text}${icon(symbol)}</button></th>`;
  }

  function rowHtml(model) {
    const favorite = state.stars.has(model.id);
    const picked = selection.includes(model.id);
    const starText = favorite ? '取消收藏' : '收藏模型';
    const pickText = picked ? '移出对比' : '加入对比';
    const metricCells = keys.map(key => {
      const val = model.scores[key];
      const winner = best[key] === val;
      return `<td class="number ${key === state.metric ? 'sorted' : ''}"><span ${winner ? 'class="top-score" title="该项全榜最高分"' : ''}>${format(val)}</span></td>`;
    }).join('');
    return `<tr data-id="${model.id}" class="${picked ? 'picked' : ''}">
      <td>${rankBadge(model.rank)}</td>
      <td class="name-column">
        <div class="model-cell">
          <button class="model-button" data-detail="${model.id}" aria-label="查看 ${escapeText(model.name)} 详情">${identity(model)}</button>
          <button class="star icon-button" data-star="${model.id}" aria-pressed="${favorite}" title="${starText}" aria-label="${starText} ${escapeText(model.name)}">${icon('star')}</button>
        </div>
      </td>
      <td class="desktop-score">${scoreBar(model.overall)}</td>
      ${metricCells}
      <td class="compact-score">${format(model.value)}</td>
      <td class="add-column"><button class="add ${picked ? 'active' : ''}" data-pick="${model.id}" title="${pickText}" aria-label="${pickText} ${escapeText(model.name)}" aria-pressed="${picked}">${icon(picked ? 'check' : 'plus')}</button></td>
    </tr>`;
  }

  function render() {
    const ranked = rankModels(models, state);
    rows = filterModels(ranked, state);
    const pages = Math.max(1, Math.ceil(rows.length / pageSize));
    state.page = Math.min(state.page, pages);
    const from = (state.page - 1) * pageSize;
    const visible = rows.slice(from, from + pageSize);
    filterChips();
    const metricNames = { ...label, overall: sourceName() };
    $('#sort-select').innerHTML = Object.entries(metricNames).map(([key, name]) =>
      `<option value="${key}" ${key === state.metric ? 'selected' : ''}>${name}</option>`).join('');
    $('#order').innerHTML = state.ascending ? `${icon('arrow-up')}升序` : `${icon('arrow-down')}降序`;
    const favoriteEmpty = state.scope === 'stars' && !state.stars.size;
    const empty = `<div class="empty"><div>${icon(favoriteEmpty ? 'star' : 'search')}</div>
      <h3>${favoriteEmpty ? '还没有收藏的模型' : '没有符合条件的模型'}</h3>
      <p>${favoriteEmpty ? '点模型旁的星标，即可收藏模型。' : '换个关键词，或调整机构和模型范围。'}</p>
      <button class="control" data-clear="filter">查看全部模型</button></div>`;
    $('#ranking-table').innerHTML = visible.length ? `<table class="scores">
      <caption class="sr-only">LiveBench ${release}，按${metricNames[state.metric]}${state.ascending ? '升' : '降'}序</caption>
      <thead><tr><th class="rank-column" scope="col">排名</th>
      <th class="name-column" scope="col">模型名称</th>
      ${headCell('overall', sourceName())}
      ${dimensions.map(([key, name]) => headCell(key, name)).join('')}
      <th class="compact-score" scope="col">${metricNames[state.metric]}</th>
      <th scope="col" class="add-column">对比</th></tr></thead>
      <tbody>${visible.map(rowHtml).join('')}</tbody></table>` : empty;
    const pager = $('#pagination');
    pager.hidden = !rows.length;
    const numbers = Array.from({length: pages}, (_, i) =>
      `<button data-page="${i + 1}" aria-label="第 ${i + 1} 页" ${state.page === i + 1 ? 'aria-current="page"' : ''}>${i + 1}</button>`);
    pager.innerHTML = `<span>${from + 1}–${from + visible.length} / ${rows.length} 个模型</span>
      <div><button aria-label="上一页" data-page="${state.page - 1}" ${state.page === 1 ? 'disabled' : ''}>${icon('chevron-left')}</button>
      ${numbers.join('')}
      <button aria-label="下一页" data-page="${state.page + 1}" ${state.page === pages ? 'disabled' : ''}>${icon('chevron-right')}</button></div>`;
    renderTray();
  }

  function update(fields) {
    if (fields.scope === 'stars') history.replaceState(null, '', '#stars');
    else if (fields.scope && state.scope === 'stars') history.replaceState(null, '', '#leaderboard');
    Object.assign(state, { page: 1 }, fields);
    render();
  }

  function clearFilter() {
    $('#search').value = '';
    update({ query: '', scope: 'all', orgs: new Set() });
  }

  function renderTray() {
    const count = selection.length;
    const tray = $('#tray');
    const isList = !$('#leaderboard').hidden;
    tray.hidden = !count || !isList;
    $('#nav-count').hidden = !count;
    $('#nav-count').textContent = count;
    document.body.classList.toggle('with-tray', !tray.hidden);
    if (tray.hidden) return;
    tray.innerHTML = `<strong>模型对比 <small>${count}/${maxSelection}</small></strong>
      <div class="chosen">${selection.map(id => {
        const model = byId.get(id);
        return `<button data-pick="${id}" title="移除 ${escapeText(model.name)}" aria-label="移除 ${escapeText(model.name)}">${logo(model)}<span>${escapeText(model.name)}</span>${icon('x')}</button>`;
      }).join('')}</div><button class="text-button" data-empty>清空</button>
      <button class="primary" data-go>${count < 2 ? '再选一个' : '开始对比'} ${icon('arrow-right')}</button>`;
  }

  function toggleSelection(id) {
    if (selection.includes(id)) selection = selection.filter(item => item !== id);
    else if (selection.length < maxSelection) selection.push(id);
    else {
      notify('最多可以同时对比 4 个模型');
      return;
    }
    render();
  }

  async function toggleStar(id) {
    if (!await account.toggle(id)) return;
    if (!state.stars.has(id)) notify('已取消收藏');
    else notify(account.user ? '已收藏到 UniGun' : '已收藏到本机');
  }

  function starLabel(id) {
    return icon('star') + (state.stars.has(id) ? '取消收藏' : '收藏模型');
  }

  function showModel(id) {
    const row = rows.find(model => model.id === id);
    const added = selection.includes(id);
    openDialog('模型详情', `<div class="detail-head">
        <div class="model-cell">${identity(row)}</div>
        <div class="detail-points"><strong>${format(row.overall)}</strong><small>${sourceName()}</small></div>
      </div>
      <div class="detail-meta"><span>${row.open ? '开放权重' : '未标注开放权重'}</span> <span>LiveBench ${release}</span></div>
      <div class="detail-bars">${dimensions.map(([key, name, explanation]) =>
        `<div title="${explanation}"><span>${name}</span>${scoreBar(row.scores[key])}</div>`).join('')}</div>
      <div class="dialog-actions"><button id="star-action" data-model="${id}" class="control">${starLabel(id)}</button>
      <button id="compare-action" class="primary">${icon(added ? 'check' : 'plus')}${added ? '移出对比' : '加入对比'}</button></div>`);
    $('#star-action').onclick = () => { toggleStar(id); modal.close(); };
    $('#compare-action').onclick = () => { toggleSelection(id); modal.close(); };
  }

  function orgDialog() {
    openDialog('按机构筛选', `<form id="org-form"><div class="org-grid">${providers.map(org =>
      `<label><input type="checkbox" name="org" value="${org}" ${state.orgs.has(org) ? 'checked' : ''}><span>${org}</span><small>${models.filter(m => m.org === org).length}</small></label>`).join('')}</div>
      <div class="dialog-actions"><button type="button" class="text-button" id="reset-org">重置</button>
        <button class="primary" type="submit">应用筛选</button></div></form>`);
    $('#reset-org').onclick = () => {
      for (const input of document.querySelectorAll('#org-form input')) input.checked = false;
    };
    $('#org-form').onsubmit = event => {
      event.preventDefault();
      const selected = new Set(new FormData(event.target).getAll('org'));
      update({ orgs: selected.size === providers.length ? new Set() : selected });
      modal.close();
    };
  }

  function weightDialog() {
    const weights = state.weights || data.weights;
    openDialog('权重设置', `<p class="dialog-note">按你的需求调整各项权重。设为 0 即忽略该项，至少保留一项。自定义分由各项成绩加权平均得到。</p>
      <form id="weight-form"><div class="weight-rows">
        ${dimensions.map(([key, name]) =>
          `<label><span>${name}</span><input type="range" name="${key}" step="0.5" min="0" max="5" value="${weights[key]}"><output>${weights[key]}×</output></label>`).join('')}
      </div><div class="dialog-actions"><button id="defaults" type="button" class="text-button">${icon('rotate-ccw')}恢复官方权重</button>
        <button class="primary" type="submit">应用权重</button></div></form>`);
    const form = $('#weight-form');
    function preview() {
      const ranges = [...form.querySelectorAll('input')];
      for (const range of ranges) range.nextElementSibling.value = range.value + '×';
      form.querySelector('[type="submit"]').disabled = ranges.every(range => !Number(range.value));
    }
    form.oninput = preview;
    $('#defaults').onclick = () => {
      for (const key of keys) form.elements[key].value = data.weights[key];
      preview();
    };
    form.onsubmit = event => {
      event.preventDefault();
      const custom = parseWeights(keys.map(key => form.elements[key].value).join(','));
      if (!custom) return;
      const original = keys.every(key => custom[key] === data.weights[key]);
      update({ weights: original ? null : custom, metric: 'overall', ascending: false });
      modal.close();
    };
  }

  function exportScores() {
    const blob = new Blob(['\ufeff', csvFor(rows, state.weights)], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `hachile-bench-${release}-${state.weights ? 'custom' : state.metric}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  function comparisonHash() {
    const params = new URLSearchParams({ models: selection.join(',') });
    if (state.weights) params.set('weights', keys.map(key => state.weights[key]).join(','));
    return '#compare?' + params;
  }

  function renderCompare() {
    const selected = rankModels(models, { weights: state.weights });
    const lookup = new Map(selected.map(model => [model.id, model]));
    const targets = selection.map(id => lookup.get(id));
    renderComparison(targets, selected, state.weights, {
      replace: ids => {
        selection = ids;
        history.replaceState(null, '', comparisonHash());
        renderCompare();
      },
      share: () => copy(new URL(comparisonHash(), location.href).href, '已复制对比链接'),
    });
    renderTray();
  }

  $('#filter').onclick = orgDialog;
  $('#weight').onclick = weightDialog;
  $('#download').onclick = exportScores;
  $('#search').oninput = event => update({ query: event.target.value });
  $('#sort-select').onchange = event => update({ metric: event.target.value, ascending: false });
  $('#order').onclick = () => update({ ascending: !state.ascending });

  document.addEventListener('keydown', event => {
    if (event.key !== '/' || $('#leaderboard').hidden || modal.open || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target.closest('input, textarea, select, [contenteditable]')) return;
    event.preventDefault();
    $('#search').focus();
  });
  function handleClick(event) {
    const button = event.target.closest('button');
    if (!button) {
      const row = event.target.closest('[data-id]');
      if (row) showModel(row.dataset.id);
      return;
    }
    const d = button.dataset;
    if (d.scope) update({ scope: d.scope });
    if (d.sort) {
      update({ metric: d.sort, ascending: d.sort === state.metric && !state.ascending });
      if (!event.detail) $(`[data-sort="${d.sort}"]`).focus();
    }
    if (d.org) { state.orgs.delete(d.org); update({}); }
    if (d.clear === 'weights') update({ weights: null });
    if (d.clear === 'filter') clearFilter();
    if (d.detail) showModel(d.detail);
    if (d.star) toggleStar(d.star);
    if (d.pick) toggleSelection(d.pick);
    if (d.page) {
      update({ page: Number(d.page) });
      $('.toolbar').scrollIntoView({ block: 'start' });
    }
    if ('empty' in d) { selection = []; render(); }
    if ('go' in d) location.hash = comparisonHash();
  }
  $('#leaderboard').addEventListener('click', handleClick);
  $('#tray').addEventListener('click', handleClick);
  renderMethod(data);
  return function showBoard(view, params, showStars) {
    if (view === 'compare') {
      if (params.has('models')) {
        selection = [...new Set(params.get('models').split(',').filter(id => byId.has(id)))].slice(0, maxSelection);
        state.weights = parseWeights(params.get('weights'));
      } else if (!selection.length) {
        selection = rankModels(models, { weights: state.weights }).slice(0, 2).map(model => model.id);
      }
      renderCompare();
    } else if (view === 'leaderboard') {
      if (showStars) state.scope = 'stars';
      else if (state.scope === 'stars') state.scope = 'all';
      render();
    } else {
      renderTray();
    }
  };
}
