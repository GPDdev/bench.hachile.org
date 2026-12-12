export const dimensions = [
  ['reasoning', '推理', '逻辑关系、空间推断和对他人认知的判断。'],
  ['coding', '编程', '在真实代码库中修复问题，并验证已有功能。'],
  ['long_agentic', '智能体', '长时间规划与执行，持续处理需求变化和多步任务。'],
  ['data_analysis', '数据分析', '在表格中识别变化、关联字段或转换数据格式。'],
  ['research', '研究', '依据开放式任务撰写报告，按评分细则检查结果。'],
  ['browser', '浏览器', '通过浏览器在网页应用中完成多步操作。'],
  ['design', '设计', '制作演示文稿、PDF 和文档，检查视觉呈现与版式结构。'],
];

export const keys = dimensions.map(([key]) => key);
export const label = Object.fromEntries([['overall', '综合得分'], ...dimensions]);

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
  const fields = ['排名', '模型', '机构', '权重公开', weights ? '自定义得分' : '综合得分', ...keys.map(key => label[key])];
  if (weights) fields.push('自定义权重');
  const lines = rows.map(row => {
    const values = [row.rank, row.name, row.org, row.open ? '是' : '否', format(row.overall), ...keys.map(key => format(row.scores[key]))];
    if (weights) values.push(keys.map(k => label[k] + '=' + weights[k]).join(' / '));
    return values;
  });
  return [fields, ...lines].map(row => row.map(field => '"' + String(field).replaceAll('"', '""') + '"').join(',')).join('\r\n');
}
