import { t, tr } from './i18n.js';
import { $, escapeText, icon, identity, openDialog } from './common.js?v=lang1';
import { dimensions, format, keys, label } from './score.js?v=lang1';

const colors = ['#3765fc', '#e9832f', '#18a795', '#ad65eb'];

function radar(models) {
  const cx = 214;
  const cy = 184;
  const radius = 138;
  function point(index, distance) {
    const angle = index / dimensions.length * Math.PI * 2;
    return [cx + Math.sin(angle) * distance, cy - Math.cos(angle) * distance];
  }
  function polygon(distances) {
    return distances.map((value, i) => point(i, value).join(',')).join(' ');
  }
  const grid = [20, 40, 60, 80, 100].map(tick =>
    `<polygon points="${polygon(keys.map(() => tick / 100 * radius))}" fill="none" stroke="var(--line)"/>`);
  const axes = dimensions.map(([, name], i) => {
    const [endX, endY] = point(i, radius);
    const [x, y] = point(i, radius + 28);
    return `<line x1="${cx}" y1="${cy}" x2="${endX}" y2="${endY}" stroke="var(--line)"/>
      <text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle" fill="var(--muted)" font-size="13">${name}</text>`;
  });
  const shapes = models.map((model, i) => {
    const values = keys.map(key => model.scores[key] / 100 * radius);
    const dots = values.map((v, j) => {
      const key = keys[j];
      const [x, y] = point(j, v);
      return `<circle cx="${x}" cy="${y}" r="3.4" stroke="var(--panel)" stroke-width="1.1"><title>${escapeText(model.name)} ${label[key]} ${format(model.scores[key])}</title></circle>`;
    });
    return `<g fill="${colors[i]}"><polygon points="${polygon(values)}" stroke="${colors[i]}" stroke-width="2.1" stroke-linejoin="round" fill-opacity=".075"/>${dots.join('')}</g>`;
  });
  return `<svg class="radar" viewBox="0 0 428 360" aria-label="${t.radar}" role="img">
    ${grid.join('')}${axes.join('')}${shapes.join('')}</svg>`;
}

function comparisonTable(models, custom) {
  const columns = models.map((model, i) =>
    `<th scope="col"><span class="legend-dot" style="--dot:${colors[i]}"></span>${escapeText(model.name)}</th>`);
  const metrics = ['overall', ...keys].map(key => {
    const values = models.map(model => key === 'overall' ? model.overall : model.scores[key]);
    const highest = Math.max(...values);
    const cells = values.map(val =>
      `<td><span class="${val === highest && Math.min(...values) < highest ? 'top-score' : ''}">${format(val)}</span></td>`);
    return `<tr><th scope="row">${custom && key === 'overall' ? t.custom : label[key]}</th>${cells.join('')}</tr>`;
  });
  return `<div class="comparison-scroll"><table class="comparison-table">
    <thead><tr><th>${t.dimension}</th>${columns.join('')}</tr></thead>
    <tbody>${metrics.join('')}</tbody></table></div>`;
}

export function renderComparison(models, pool, weights, actions) {
  const cards = models.map((model, index) => `<div class="compare-card" style="--tone:${colors[index]}">
    <button class="model-button" data-change="${index}" aria-label="${t.change} ${escapeText(model.name)}">${identity(model)}${icon('chevron-down')}</button>
    <button class="icon-button" data-remove="${index}" title="${t.remove}" aria-label="${t.remove} ${escapeText(model.name)}">${icon('x')}</button></div>`);
  if (models.length < 4) {
    cards.push(`<button class="add-model" data-change="${models.length}">${icon('plus')}${t.addModel}</button>`);
  }
  const ids = models.map(model => model.id);
  const enough = models.length >= 2;
  $('#compare').innerHTML = `<header class="page-title">
    <div><h1>${t.compare}</h1><p>${t.compareIntro}</p></div>
    <button class="control" id="share" ${enough ? '' : 'disabled'}>${icon('link-2')}${t.share}</button>
    </header>
    <div class="compare-picker">${cards.join('')}</div>
    ${weights ? `<p class="weight-summary">${t.customWeights} ${keys.map(key => label[key] + ' ' + weights[key] + '×').join(', ')}</p>` : ''}
    ${enough ? `<div class="compare-panels"><section class="panel radar-card">
      <h2>${t.profile}</h2>${radar(models)}<div class="legend">${models.map((m, i) =>
        `<span><i class="legend-dot" style="--dot:${colors[i]}"></i>${escapeText(m.name)}</span>`).join('')}</div>
      </section><section class="panel compare-data">
      <h2>${t.scores}</h2>${comparisonTable(models, weights)}
      <p class="caption">${t.scoreNote}</p></section></div>` :
      `<div class="panel empty">${icon('git-compare-arrows')}<h3>${models.length ? t.needOne : t.needTwo}</h3>
      <button class="primary" data-change="${models.length}">${icon('plus')}${t.choose}</button></div>`}
    <p class="caption">${t.source} <a href="https://livebench.ai/" target="_blank" rel="noopener noreferrer">LiveBench 2.0</a> / <a href="#method">${t.method}</a></p>`;

  function choose(index) {
    const available = pool.filter(model => !ids.includes(model.id));
    openDialog(index === ids.length ? t.addModel : t.replace, `<label class="search-box wide">
      ${icon('search')}<input type="search" id="model-search" placeholder="${t.search}" aria-label="${t.search}"></label>
      <div class="choices" id="choices"></div>`);
    const choices = $('#choices');
    function list() {
      const query = $('#model-search').value.trim().toLowerCase();
      const matches = available.filter(m => [m.name, m.org, m.id].join(' ').toLowerCase().includes(query));
      choices.innerHTML = matches.map(model =>
        `<button class="model-button" data-option="${model.id}">${identity(model)}<strong>${format(model.overall)}</strong></button>`
      ).join('') || '<p class="caption">${t.noAdd}</p>';
    }
    list();
    $('#model-search').oninput = list;
    $('#model-search').focus();
    choices.onclick = event => {
      const option = event.target.closest('[data-option]');
      if (!option) return;
      ids[index] = option.dataset.option;
      $('#modal').close();
      actions.replace(ids);
    };
  }
  $('#share').onclick = actions.share;
  for (const button of document.querySelectorAll('[data-change]')) {
    button.onclick = () => choose(Number(button.dataset.change));
  }
  for (const button of document.querySelectorAll('[data-remove]')) {
    button.onclick = () => actions.replace(ids.filter((_, i) => i !== Number(button.dataset.remove)));
  }
}

export function renderMethod(data) {
  const source = `<a href="https://livebench.ai/" target="_blank" rel="noopener noreferrer">LiveBench 2.0 ${icon('arrow-up-right')}</a>`;
  const license = '<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>';
  $('#method').innerHTML = `<header class="page-title"><div><h1>${t.method}</h1>
    <p>${t.methodIntro}</p></div></header>
    <div class="method-layout">
      <article class="panel prose">
        <h2>${t.originTitle}</h2>
        <p>${tr('origin', source, data.release, data.retrieved)}</p>
        <h2>${t.formulaTitle}</h2>
        <p>${t.formula}</p>
        <div class="method-table"><table><thead><tr><th>${t.dimension}</th><th>${t.factor}</th><th>${t.measures}</th></tr></thead>
          <tbody>${dimensions.map(([key, name, description]) =>
            `<tr><th>${name}</th><td>${data.weights[key]}×</td><td>${description}</td></tr>`).join('')}</tbody></table></div>
        <h2>${t.readTitle}</h2>
        <p>${t.read}</p>
        <p>${t.adjust}</p>
        <h2>${t.limitsTitle}</h2>
        <p>${t.limits}</p>
      </article>
      <aside>
        <section class="panel prose">
          <h2>${t.downloads}</h2>
          <p>${tr('attribution', 'LiveBench', license)}</p>
          <div class="source-links">
            <a href="${data.source}">${t.raw} ${icon('download')}</a>
            <a href="${data.categories}" target="_blank" rel="noopener noreferrer">${t.official} ${icon('arrow-up-right')}</a>
            <a href="${data.source.replace('table.csv', 'notes.json')}" target="_blank" rel="noopener noreferrer">${t.notes} ${icon('arrow-up-right')}</a>
            <a href="/data/livebench.json" download>${t.snapshot} ${icon('download')}</a>
          </div>
        </section>
        <section class="panel prose">
          <h2>${t.lab}</h2>
          <p>${t.testAbout}</p>
          <p>${t.storage}</p>
          <p>${t.testStorage}</p>
          <a href="#lab" class="text-button">${t.enterLab} ${icon('arrow-right')}</a>
        </section>
      </aside>
    </div>`;
}
