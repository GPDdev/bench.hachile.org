import { t } from './i18n.js';
export const dimensions = [
  ['reasoning', t.reasoning, t.taskReasoning],
  ['coding', t.coding, t.taskCoding],
  ['long_agentic', t.long_agentic, t.taskAgent],
  ['data_analysis', t.data_analysis, t.taskData],
  ['research', t.research, t.taskResearch],
  ['browser', t.browser, t.taskBrowser],
  ['design', t.design, t.taskDesign],
];

export const keys = dimensions.map(([key]) => key);
export const label = Object.fromEntries([['overall', t.overall], ...dimensions]);

export function weightedScore(scores, weights) {
  let sum = 0;
  let total = 0;
  for (const key of keys) {
    if (scores[key] == null) continue;
    const weight = weights[key];
    sum += scores[key] * weight;
    total += weight;
  }
  return total ? sum / total : null;
}

export function parseWeights(text) {
  if (!text) return null;
  const parts = text.split(',');
  const valid = parts.length === keys.length && parts.every(part => /^[0-5](?:\.5)?$/.test(part) && Number(part) <= 5);
  if (!valid || !parts.some(Number)) return null;
  return Object.fromEntries(keys.map((key, i) => [key, Number(parts[i])]));
}

export function rankModels(models, { weights, metric = 'overall', ascending = false }) {
  const rows = models.map(model => {
    const average = weights ? weightedScore(model.scores, weights) : model.overall;
    return { ...model, overall: average, value: metric === 'overall' ? average : model.scores[metric] };
  });
  rows.sort((a, b) => {
    if (a.value === null || b.value === null) return Number(a.value === null) - Number(b.value === null);
    return b.value - a.value;
  });
  rows.forEach((row, i) => {
    row.rank = i + 1;
  });
  return ascending ? rows.reverse() : rows;
}

export function filterModels(models, { query, scope, orgs, stars }) {
  const words = query.trim().toLowerCase().split(/\s+/);
  return models.filter(model => {
    if (scope === 'open' && !model.open) return false;
    if (scope === 'stars' && !stars.has(model.id)) return false;
    if (orgs.size && !orgs.has(model.org)) return false;
    const haystack = [model.name, model.org, model.id].join(' ').toLowerCase();
    return words.every(word => haystack.includes(word));
  });
}

export function format(value) {
  return value == null ? '—' : value.toFixed(1);
}

export function csvFor(rows, weights) {
  const fields = [t.rank, t.model, t.provider, t.open, weights ? t.custom : t.overall, ...keys.map(key => label[key])];
  if (weights) fields.push(t.customWeights);
  const lines = rows.map(row => {
    const values = [row.rank, row.name, row.org, row.open ? t.yes : t.no, format(row.overall), ...keys.map(key => format(row.scores[key]))];
    if (weights) values.push(keys.map(k => label[k] + '=' + weights[k]).join(' / '));
    return values;
  });
  return [fields, ...lines].map(row => row.map(field => '"' + String(field).replaceAll('"', '""') + '"').join(',')).join('\r\n');
}
