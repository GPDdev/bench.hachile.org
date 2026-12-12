import { lang, locale, t, tr } from './i18n.js';
import { $, copy, escapeText, icon, openDialog, readList, save } from './common.js?v=lang1';
import { evaluate, makePrompt, parseAnswers, questions, testId } from './questions.js?v=lang1';

const storeKey = 'hachile-bench-lab-v1' + (lang === 'zh' ? '' : '-' + lang);

function report(record) {
  const { score, right, groups, results } = evaluate(record.answers);
  const bars = Object.entries(groups).map(([name, group]) => `<div>
    <span>${name}</span><b>${group.right} / ${group.total}</b>
    <div><i style="width:${100 * group.right / group.total}%"></i></div></div>`);
  const questionRows = questions.map((question, i) => {
    const correct = results[i];
    return `<details class="answer">
      <summary><span class="${correct ? 'right' : 'wrong'}">${icon(correct ? 'circle-check' : 'circle-x')}</span>
        ${tr('question', i + 1)} / ${question.area} <small>${correct ? t.right : t.wrong}</small>${icon('chevron-down')}</summary>
      <p>${escapeText(question.prompt)}</p>
      <p>${t.response} <strong>${escapeText(record.answers[i]) || t.missing}</strong><br>${t.key} <strong>${escapeText(question.answer)}</strong></p>
      <p>${question.why}</p></details>`;
  });
  openDialog(t.report, `<div class="lab-result"><div><h3>${escapeText(record.model)}</h3>
    <p>${tr('correct', right, questions.length)}</p></div><strong>${score}<small> ${t.points}</small></strong></div>
    <div class="result-bars">${bars.join('')}</div>
    <h3 class="review-title">${t.review}</h3>${questionRows.join('')}`);
}

export function startLab() {
  const history = readList(storeKey).filter(item => item?.test === testId && typeof item.model === 'string'
    && Number.isFinite(item.time) && Array.isArray(item.answers) && item.answers.length === questions.length);
  const subjects = [...new Set(questions.map(q => q.area))];
  $('#lab').innerHTML = `<header class="page-title"><div><h1>${t.lab}</h1>
    <p>${t.labIntro}</p></div></header>
    <div class="lab-layout">
      <section class="panel lab-form">
        <div class="lab-tag">${icon('flask-conical')} ${testId}</div>
        <h2>${t.labTitle}</h2>
        <p>${t.labSummary}</p>
        <div class="categories">${subjects.map((name, i) => `<span>${icon(['brain', 'chart-column', 'code-xml', 'clipboard-check'][i])}${name}</span>`).join('')}</div>
        <h3>${t.send}</h3>
        <p>${t.sendHelp}</p>
        <div class="lab-actions">
          <button class="primary" id="copy-prompt">${icon('copy')}${t.copyPrompt}</button>
          <button class="control" id="preview">${t.preview}</button>
        </div>
        <h3>${t.paste}</h3>
        <form id="lab-form">
          <label>${t.modelName}<input type="text" name="model" placeholder="${t.modelHint}" required maxlength="60"></label>
          <label>${t.response}<textarea name="answers" required rows="4" maxlength="5000" placeholder="${t.answerHint}"></textarea></label>
          <p class="error" id="lab-error" role="alert" hidden></p>
          <button type="submit" class="primary">${t.grade} ${icon('arrow-right')}</button>
        </form>
      </section>
      <section class="panel lab-history">
        <h2>${t.history}</h2>
        <p>${t.historyIntro}</p>
        <div id="history-list"></div>
        <details class="scoring-notes"><summary>${t.rules} ${icon('chevron-down')}</summary>
          <p>${t.ruleText}</p></details>
      </section>
    </div>`;

  function renderHistory() {
    const rows = history.map((record, index) => ({ ...record, index, score: evaluate(record.answers).score }));
    rows.sort((a, b) => b.score - a.score || b.time - a.time);
    $('#history-list').innerHTML = rows.length ? rows.map((record, i) => `<div class="history-item">
      <button data-record="${record.index}" title="${t.viewReport}"><span>${i + 1}</span><span class="model-label">
      <strong>${escapeText(record.model)}</strong><small>${new Date(record.time).toLocaleString(locale, {hour12: false})}</small></span>
      <b>${record.score}</b></button>
      <button class="icon-button" data-delete="${record.index}" title="${t.delete}" aria-label="${t.delete} ${escapeText(record.model)}">${icon('trash-2')}</button>
      </div>`).join('') : `<div class="empty"><div>${icon('chart-column')}</div><h3>${t.emptyLab}</h3>
        <p>${t.emptyLabHint}</p></div>`;
  }
  $('#history-list').onclick = event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-record')) return report(history[button.dataset.record]);
    if (!confirm(t.confirm)) return;
    history.splice(Number(button.dataset.delete), 1);
    save(storeKey, history);
    renderHistory();
  };
  $('#preview').onclick = () => {
    openDialog(t.preview, `<pre class="prompt">${escapeText(makePrompt())}</pre>
      <div class="dialog-actions"><button class="primary" id="copy-preview">${icon('copy')}${t.copyPrompt}</button></div>`);
    $('#copy-preview').onclick = () => {
      $('#modal').close();
      $('#copy-prompt').click();
    };
  };
  $('#copy-prompt').onclick = () => copy(makePrompt(), t.promptCopied);
  $('#lab-form').onsubmit = event => {
    event.preventDefault();
    const fields = event.target.elements;
    const error = $('#lab-error');
    const model = fields.model.value.trim();
    try {
      if (!model) throw new Error(t.requireModel);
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
