import { $, escapeText, icon, identity, openDialog } from './common.js';
import { dimensions, format, keys, label } from './score.js';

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
  return `<svg class="radar" viewBox="0 0 428 360" aria-label="模型七项能力雷达图，中心为零分，外圈为一百分" role="img">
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
    return `<tr><th scope="row">${custom && key === 'overall' ? '自定义分' : label[key]}</th>${cells.join('')}</tr>`;
  });
  return `<div class="comparison-scroll"><table class="comparison-table">
    <thead><tr><th>能力维度</th>${columns.join('')}</tr></thead>
    <tbody>${metrics.join('')}</tbody></table></div>`;
}

export function renderComparison(models, pool, weights, actions) {
  const cards = models.map((model, index) => `<div class="compare-card" style="--tone:${colors[index]}">
    <button class="model-button" data-change="${index}" aria-label="更换 ${escapeText(model.name)}">${identity(model)}${icon('chevron-down')}</button>
    <button class="icon-button" data-remove="${index}" title="移除" aria-label="移除 ${escapeText(model.name)}">${icon('x')}</button></div>`);
  if (models.length < 4) {
    cards.push(`<button class="add-model" data-change="${models.length}">${icon('plus')}添加模型</button>`);
  }
  const ids = models.map(model => model.id);
  const enough = models.length >= 2;
  $('#compare').innerHTML = `<header class="page-title">
    <div><h1>模型对比</h1><p>选择 2 至 4 个模型，查看各项得分和能力分布。</p></div>
    <button class="control" id="share" ${enough ? '' : 'disabled'}>${icon('link-2')}复制对比链接</button>
    </header>
    <div class="compare-picker">${cards.join('')}</div>
    ${weights ? `<p class="weight-summary">自定义权重　${keys.map(key => label[key] + ' ' + weights[key] + '×').join('，')}</p>` : ''}
    ${enough ? `<div class="compare-panels"><section class="panel radar-card">
      <h2>能力分布</h2>${radar(models)}<div class="legend">${models.map((m, i) =>
        `<span><i class="legend-dot" style="--dot:${colors[i]}"></i>${escapeText(m.name)}</span>`).join('')}</div>
      </section><section class="panel compare-data">
      <h2>分项得分</h2>${comparisonTable(models, weights)}
      <p class="caption">满分 100 分，蓝色标出所选模型中的最高分。</p></section></div>` :
      `<div class="panel empty">${icon('git-compare-arrows')}<h3>${models.length ? '再选一个模型即可对比' : '选择两个模型开始对比'}</h3>
      <button class="primary" data-change="${models.length}">${icon('plus')}选择模型</button></div>`}
    <p class="caption">数据来自 <a href="https://livebench.ai/" target="_blank" rel="noopener noreferrer">LiveBench 2.0</a>，<a href="#method">查看评测说明</a>。</p>`;

  function choose(index) {
    const available = pool.filter(model => !ids.includes(model.id));
    openDialog(index === ids.length ? '添加模型' : '更换模型', `<label class="search-box wide">
      ${icon('search')}<input type="search" id="model-search" placeholder="搜索模型或机构" aria-label="搜索模型或机构"></label>
      <div class="choices" id="choices"></div>`);
    const choices = $('#choices');
    function list() {
      const query = $('#model-search').value.trim().toLowerCase();
      const matches = available.filter(m => [m.name, m.org, m.id].join(' ').toLowerCase().includes(query));
      choices.innerHTML = matches.map(model =>
        `<button class="model-button" data-option="${model.id}">${identity(model)}<strong>${format(model.overall)}</strong></button>`
      ).join('') || '<p class="caption">找不到可添加的模型，请换个关键词。</p>';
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
  $('#method').innerHTML = `<header class="page-title"><div><h1>评测说明</h1>
    <p>了解公开榜单的评分方法和评测实验室的使用方式。</p></div></header>
    <div class="method-layout">
      <article class="panel prose">
        <h2>数据从哪里来？</h2>
        <p>公开榜单基于 <a href="https://livebench.ai/" target="_blank" rel="noopener noreferrer">LiveBench 2.0 ${icon('arrow-up-right')}</a> 的 ${data.release} 版评测，本站于 ${data.retrieved} 整理。模型名称、机构、开放权重标记和综合分依照该版本的公开榜单。它们反映这批任务中的表现，模型更新后实际体验可能不同。</p>
        <h2>怎样计算综合分？</h2>
        <p>各项成绩为相应任务的平均分，范围为 0 至 100。综合分按下表权重加权平均。缺失项不计入分母，实测零分计入。榜单默认采用来源公布的一位小数和排列次序，同分显示时也保留该顺序。</p>
        <div class="method-table"><table><thead><tr><th>能力</th><th>权重</th><th>考察内容</th></tr></thead>
          <tbody>${dimensions.map(([key, name, description]) =>
            `<tr><th>${name}</th><td>${data.weights[key]}×</td><td>${description}</td></tr>`).join('')}</tbody></table></div>
        <h2>怎样读榜单？</h2>
        <p>点表头可按单项能力排序，再点一次切换升降序。排名是该项在全榜中的位置，筛选后保留原名次。蓝色底纹标记各单项全榜最高分。点模型可查看详情，点星标可收藏，点加号可加入对比。</p>
        <p>调整权重后，本站用公开的分项成绩重新计算自定义分。权重为 0 的项目会跳过。导出的 CSV 包括当前筛选结果的所有页。复制对比链接会同时保留所选模型和自定义权重。</p>
        <h2>如何理解评测差异？</h2>
        <p>LiveBench 采用单次运行的结果。重试后仍无法测量的任务记零分，例如无法接收截图会影响浏览器任务。评测通常采用模型支持的最高推理强度，模型名中的额外标记表示所用设置。细微分差应结合各项任务一起看。</p>
      </article>
      <aside>
        <section class="panel prose">
          <h2>下载与引用</h2>
          <p>分数来自 LiveBench，依照 <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a> 整理。Hachile 提供中文说明、筛选和自定义加权。</p>
          <div class="source-links">
            <a href="${data.source}">原始分项成绩 CSV ${icon('download')}</a>
            <a href="${data.categories}" target="_blank" rel="noopener noreferrer">官方权重 JSON ${icon('arrow-up-right')}</a>
            <a href="${data.source.replace('table.csv', 'notes.json')}" target="_blank" rel="noopener noreferrer">评测版本注释 ${icon('arrow-up-right')}</a>
            <a href="./data/livebench.json" download>本站数据快照 JSON ${icon('download')}</a>
          </div>
        </section>
        <section class="panel prose">
          <h2>评测实验室</h2>
          <p>实验室采用 Hachile 编写的中文题组，按标准答案自动评分。题目和分数独立于 LiveBench，适合用同一份提示词快速比较模型表现。</p>
          <p>访客收藏仅保存在此浏览器。登录 UniGun 后只同步收藏的模型编号，原有收藏可手动导入。退出本站后恢复访客收藏。</p>
          <p>自测记录和答案只保存在本机。清除网站数据会删除访客收藏和自测记录。</p>
          <a href="#lab" class="text-button">进入实验室 ${icon('arrow-right')}</a>
        </section>
      </aside>
    </div>`;
}
