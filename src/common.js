import { t } from './i18n.js';
export const $ = selector => document.querySelector(selector);

export function icon(name, extra = '') {
  return `<svg aria-hidden="true" class="ico ${extra}"><use href="/assets/icons.svg?v=lang1#${name}"/></svg>`;
}

export function escapeText(value) {
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(value).replace(/[&<>"']/g, char => entities[char]);
}

const modelIcons = {
  'Google': 'gemini', 'Anthropic': 'claude', 'OpenAI': 'openai', 'xAI': 'grok',
  'DeepSeek': 'deepseek', 'Alibaba': 'qwen', 'Moonshot AI': 'kimi', 'Z.AI': 'zai',
  'NVIDIA': 'nvidia', 'Xiaomi': 'xiaomimimo', 'MiniMax': 'minimax', 'Amazon': 'aws',
  'StepFun': 'stepfun', 'Mistral AI': 'mistral', 'Meta': 'muse',
};
const mono = new Set(['openai', 'grok', 'zai', 'xiaomimimo']);

export function logo(model) {
  const file = model.id.startsWith('gemma-') ? 'gemma' : modelIcons[model.org];
  if (!file) {
    return `<span class="initials" aria-hidden="true">${model.org === 'Abacus.AI' ? 'A' : 'TM'}</span>`;
  }
  return `<img alt="" class="model-icon ${mono.has(file) ? 'mono-logo' : ''}" src="/assets/models/${file}.svg" width="29" height="29">`;
}

export function identity(model) {
  return `${logo(model)}<span class="model-label"><strong>${escapeText(model.name)}</strong><small>${escapeText(model.org)}</small></span>`;
}

export function readList(key) {
  try {
    const items = JSON.parse(localStorage.getItem(key));
    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    notify(t.noStorage);
  }
}

let timer;
export function notify(text) {
  const toast = $('.toast');
  toast.textContent = text;
  toast.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => { toast.hidden = true; }, 2600);
}

export async function copy(text, feedback) {
  try {
    await navigator.clipboard.writeText(text);
    notify(feedback);
  } catch {
    openDialog(t.copyContent, `<textarea id="manual-copy" rows="7" readonly aria-label="${t.copyContent}">${escapeText(text)}</textarea>`);
    $('#manual-copy').select();
  }
}

export function openDialog(title, content) {
  const modal = $('#modal');
  modal.innerHTML = `<header><h2 id="dialog-title">${escapeText(title)}</h2>
    <button class="icon-button" aria-label="${t.close}" data-dismiss>${icon('x')}</button></header>${content}`;
  modal.querySelector('[data-dismiss]').onclick = () => modal.close();
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
  modal.onclick = e => {
    if (e.target !== modal) return;
    const box = modal.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) modal.close();
  };
}
