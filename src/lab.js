import { $, copy, escapeText, icon, openDialog, readList, save } from './common.js';
import { evaluate, makePrompt, parseAnswers, questions, testId } from './questions.js';

const storeKey = 'hachile-bench-lab-v1';

function report(record) {
  const { score, right, groups, results } = evaluate(record.answers);
  const bars = Object.entries(groups).map(([name, group]) => `<div>
    <span>${name}</span><b>${group.right} / ${group.total}</b>
    <div><i style="width:${100 * group.right / group.total}%"></i></div></div>`);
  const questionRows = questions.map((question, i) => {
    const correct = results[i];
    return `<details class="answer">
      <summary><span class="${correct ? 'right' : 'wrong'}">${icon(correct ? 'circle-check' : 'circle-x')}</span>
        第 ${i + 1} 题　${question.area} <small>${correct ? '正确' : '错误'}</small>${icon('chevron-down')}</summary>
      <p>${escapeText(question.prompt)}</p>
      <p>模型回答　<strong>${escapeText(record.answers[i]) || '未作答'}</strong><br>标准答案　<strong>${escapeText(question.answer)}</strong></p>
      <p>${question.why}</p></details>`;
  });
  openDialog('自测报告', `<div class="lab-result"><div><h3>${escapeText(record.model)}</h3>
    <p>答对 ${right} / ${questions.length} 题</p></div><strong>${score}<small> 分</small></strong></div>
    <div class="result-bars">${bars.join('')}</div>
    <h3 class="review-title">逐题解析</h3>${questionRows.join('')}`);
}

export function startLab() {
  const history = readList(storeKey).filter(item => item?.test === testId && typeof item.model === 'string'
    && Number.isFinite(item.time) && Array.isArray(item.answers) && item.answers.length === questions.length);
  const subjects = [...new Set(questions.map(q => q.area))];
  $('#lab').innerHTML = `<header class="page-title"><div><h1>评测实验室</h1>
    <p>用同一套中文题测试你常用的模型。评分在浏览器内完成，回答和成绩仅保存在本机。</p></div></header>
    <div class="lab-layout">
      <section class="panel lab-form">
        <div class="lab-tag">${icon('flask-conical')} ${testId}</div>
        <h2>中文基础能力测试</h2>
        <p>共 ${questions.length} 题，每项 3 题。各题等分，满分 100 分。</p>
        <div class="categories">${subjects.map((name, i) => `<span>${icon(['brain', 'chart-column', 'code-xml', 'clipboard-check'][i])}${name}</span>`).join('')}</div>
        <h3>1. 把题目发给模型</h3>
        <p>在待测模型中新建对话，粘贴整段题目，保留原有的作答格式要求。</p>
        <div class="lab-actions">
          <button class="primary" id="copy-prompt">${icon('copy')}复制全部题目</button>
          <button class="control" id="preview">预览题目</button>
        </div>
        <h3>2. 粘贴回答并评分</h3>
        <form id="lab-form">
          <label>模型名称<input type="text" name="model" placeholder="填写模型和版本" required maxlength="60"></label>
          <label>模型回答<textarea name="answers" required rows="4" maxlength="5000" placeholder='粘贴包含 12 个答案的 JSON 数组'></textarea></label>
          <p class="error" id="lab-error" role="alert" hidden></p>
          <button type="submit" class="primary">查看评分 ${icon('arrow-right')}</button>
        </form>
      </section>
      <section class="panel lab-history">
        <h2>本机自测榜</h2>
        <p>保留最近 30 次自测，按得分排序。结果独立于 LiveBench 公开榜单。</p>
        <div id="history-list"></div>
        <details class="scoring-notes"><summary>评分规则 ${icon('chevron-down')}</summary>
          <p>每题去除首尾空白后与标准答案逐字比较，区分大小写及中英文标点。空答案按错误计分。结果按正确率换算成百分制，并保留一位小数。</p></details>
      </section>
    </div>`;

  function renderHistory() {
    const rows = history.map((record, index) => ({ ...record, index, score: evaluate(record.answers).score }));
    rows.sort((a, b) => b.score - a.score || b.time - a.time);
    $('#history-list').innerHTML = rows.length ? rows.map((record, i) => `<div class="history-item">
      <button data-record="${record.index}" title="查看报告"><span>${i + 1}</span><span class="model-label">
      <strong>${escapeText(record.model)}</strong><small>${new Date(record.time).toLocaleString('zh-CN', {hour12: false})}</small></span>
      <b>${record.score}</b></button>
      <button class="icon-button" data-delete="${record.index}" title="删除记录" aria-label="删除 ${escapeText(record.model)} 的记录">${icon('trash-2')}</button>
      </div>`).join('') : `<div class="empty"><div>${icon('chart-column')}</div><h3>还没有自测记录</h3>
        <p>完成第一轮测试后，可在这里查看成绩和逐题解析。</p></div>`;
  }
  $('#history-list').onclick = event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-record')) return report(history[button.dataset.record]);
    if (!confirm('从本机删除这条自测记录？')) return;
    history.splice(Number(button.dataset.delete), 1);
    save(storeKey, history);
    renderHistory();
  };
  $('#preview').onclick = () => {
    openDialog('题目预览', `<pre class="prompt">${escapeText(makePrompt())}</pre>
      <div class="dialog-actions"><button class="primary" id="copy-preview">${icon('copy')}复制全部题目</button></div>`);
    $('#copy-preview').onclick = () => {
      $('#modal').close();
      $('#copy-prompt').click();
    };
  };
  $('#copy-prompt').onclick = () => copy(makePrompt(), '已复制全部题目和作答要求');
  $('#lab-form').onsubmit = event => {
    event.preventDefault();
    const fields = event.target.elements;
    const error = $('#lab-error');
    const model = fields.model.value.trim();
    try {
      if (!model) throw new Error('请填写模型名称。');
      const answers = parseAnswers(fields.answers.value);
      const record = { test: testId, time: Date.now(), model, answers };
      history.unshift(record);
      history.splice(30);
      save(storeKey, history);
      renderHistory();
      fields.answers.value = '';
      error.hidden = true;
      report(record);
    } catch (err) {
      error.hidden = false;
      error.textContent = err.message;
    }
  };
  renderHistory();
}
