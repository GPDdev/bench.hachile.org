import { lang, locale, t, tr } from './i18n.js';
export const testId = 'Hachile-12 v1' + (lang === 'zh' ? '' : ' (' + locale + ')');
export const questions = [
  {
    area: t.logic,
    prompt: t.q1,
    answer: t.a1,
    why: t.w1,
  },
  {
    area: t.logic,
    prompt: t.q2,
    answer: 'ACDB',
    why: t.w2,
  },
  {
    area: t.logic,
    prompt: t.q3,
    answer: '8',
    why: t.w3,
  },
  {
    area: t.math,
    prompt: t.q4,
    answer: '71',
    why: t.w4,
  },
  {
    area: t.math,
    prompt: t.q5,
    answer: '82.5',
    why: t.w5,
  },
  {
    area: t.math,
    prompt: t.q6,
    answer: '24',
    why: t.w6,
  },
  {
    area: t.code,
    prompt: t.python + '\na = [[0]] * 3\na[1].append(2)\na[2] = [5]\nprint(sum(map(sum, a)))',
    answer: '9',
    why: t.w7,
  },
  {
    area: t.code,
    prompt: t.javascript + '\nconst a = [9, 10, 2, 31];\nconsole.log(a.sort().slice(1, 3).join("-"));',
    answer: '2-31',
    why: t.w8,
  },
  {
    area: t.code,
    prompt: t.python + '\ns = 0\nfor i in range(1, 8):\n    if i % 3 == 0:\n        continue\n    s = (s * 2 + i) % 11\nprint(s)',
    answer: '10',
    why: t.w9,
  },
  {
    area: t.instructions,
    prompt: t.q10,
    answer: t.a10,
    why: t.w10,
  },
  {
    area: t.instructions,
    prompt: t.q11,
    answer: 'eLihcaH',
    why: t.w11,
  },
  {
    area: t.instructions,
    prompt: t.q12,
    answer: 'R3,R4,R1',
    why: t.w12,
  },
];

export function makePrompt() {
  const items = questions.map((q, i) => `${i + 1}. ${q.prompt}`);
  return t.prompt + '\n\n' + items.join('\n\n');
}

export function parseAnswers(input) {
  let result;
  try {
    result = JSON.parse(input.trim().replace(/^\x60{3}(?:json)?\s*/i, '').replace(/\s*\x60{3}$/, ''));
  } catch {
    throw new Error(t.badJson);
  }
  if (Array.isArray(result?.answers)) result = result.answers;
  if (!Array.isArray(result) || result.length !== questions.length) {
    throw new Error(tr('wrongCount', questions.length, Array.isArray(result) ? result.length : 0));
  }
  if (result.some(value => !['string', 'number'].includes(typeof value) || String(value).length > 150)) {
    throw new Error(t.badType);
  }
  return result.map(value => String(value).trim());
}

export function evaluate(answers) {
  const groups = {};
  const results = questions.map((q, i) => {
    const correct = q.answer === answers[i];
    const group = groups[q.area] ??= { right: 0, total: 0 };
    group.right += Number(correct);
    group.total++;
    return correct;
  });
  const right = results.filter(Boolean).length;
  return { groups, results, right, score: (100 * right / questions.length).toFixed(1) };
}
