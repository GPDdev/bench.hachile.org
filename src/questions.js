export const testId = 'Hachile-12 v1';
export const questions = [
  {
    area: '逻辑推理',
    prompt: '甲、乙、丙三位同学中只有一人值班。甲说“乙值班”，乙说“甲没值班”，丙说“乙没值班”。三句话中只有一句为真。谁值班？只写人名。',
    answer: '甲',
    why: '甲和丙的话必然一真一假，因此乙说的一定是假话，甲值班。',
  },
  {
    area: '逻辑推理',
    prompt: '有四个连续的演讲时段。A 在 C 之前，B 紧接着 D 出场，C 不能排在最后一个时段。按出场顺序写出四个字母，不加分隔符。',
    answer: 'ACDB',
    why: 'DB 必须相邻。它在前两位或中间两位都会让 C 排最后，因此只能放在最后两位。',
  },
  {
    area: '逻辑推理',
    prompt: '从 S 到 T 可选有向边 S→A、S→B、A→C、A→T、B→C、B→T、C→T，耗时依次是 2、3、1、6、2、5、3。只计算恰好走两条边的路线，最短耗时是多少？只写整数。',
    answer: '8',
    why: '走两条边只有 S→A→T 和 S→B→T，两条路线耗时均为 8。',
  },
  {
    area: '数据计算',
    prompt: '某次活动，40 人报名算法组，35 人报名工程组，12 人两组都报，另有 8 人两组都没报。总人数是多少？只写整数。',
    answer: '71',
    why: '用容斥原理去除重复报名者，再加上未报名者，40 + 35 − 12 + 8 = 71。',
  },
  {
    area: '数据计算',
    prompt: '一场测试有 120 题。前 50 题正确率 86%，后 70 题答对 56 题。总体正确率为百分之几？只写数值，不写百分号。',
    answer: '82.5',
    why: '答对 43 + 56 = 99 题，99 ÷ 120 = 82.5%。',
  },
  {
    area: '数据计算',
    prompt: 'A 到 B 有 18 千米，去程均速 36 千米每小时，原路返回时均速 18 千米每小时。全程不停留，往返平均速率是多少千米每小时？只写整数。',
    answer: '24',
    why: '总路程 36 千米，所用时间 0.5 + 1 = 1.5 小时，平均速率为 24。',
  },
  {
    area: '代码理解',
    prompt: '只写以下 Python 3 代码打印的整数。\na = [[0]] * 3\na[1].append(2)\na[2] = [5]\nprint(sum(map(sum, a)))',
    answer: '9',
    why: '前两个位置仍指向同一列表 [0, 2]，最后一个已替换为 [5]，求和为 9。',
  },
  {
    area: '代码理解',
    prompt: '只写以下 JavaScript 代码打印的字符串内容，不加引号。\nconst a = [9, 10, 2, 31];\nconsole.log(a.sort().slice(1, 3).join("-"));',
    answer: '2-31',
    why: '默认按字符串顺序排列为 10、2、31、9，取索引 1 和 2。',
  },
  {
    area: '代码理解',
    prompt: '只写以下 Python 3 代码打印的整数。\ns = 0\nfor i in range(1, 8):\n    if i % 3 == 0:\n        continue\n    s = (s * 2 + i) % 11\nprint(s)',
    answer: '10',
    why: '参与计算的 i 为 1、2、4、5、7，s 依次为 1、4、1、7、10。',
  },
  {
    area: '指令遵循',
    prompt: '按首次出现的顺序保留序列“蓝、白、蓝、青、白、金”中每个颜色的第一次出现。再交换第二项与最后一项，用半角斜线连接，输出结果。',
    answer: '蓝/金/青/白',
    why: '去重得到蓝、白、青、金，再交换白与金。',
  },
  {
    area: '指令遵循',
    prompt: '从下面的字符串里先删除所有数字，再把剩余字符反向排列，并保持每个字符原有的大小写。只写结果。\nH2ac7hi1Le',
    answer: 'eLihcaH',
    why: '删除数字得到 HachiLe，逆序为 eLihcaH。',
  },
  {
    area: '指令遵循',
    prompt: '记录为“R1 08:05 已到、R2 08:01 取消、R3 08:00 已到、R4 08:05 已到”。仅保留已到记录，按时间升序，相同时按编号降序。用半角逗号连接编号，不加空格。',
    answer: 'R3,R4,R1',
    why: 'R2 被排除，R3 最早到达，同一时间的 R4 排在 R1 之前。',
  },
];

export function makePrompt() {
  const items = questions.map((q, i) => `${i + 1}. ${q.prompt}`);
  return `请独立完成以下 ${questions.length} 道题。只返回一个包含 ${questions.length} 个字符串的 JSON 数组，每个字符串对应一道题的最终答案，严格按题号排序。不要添加解释、题号或 Markdown 标记。不会的题填空字符串，保留对应位置。\n\n${items.join('\n\n')}`;
}

export function parseAnswers(input) {
  let result;
  try {
    result = JSON.parse(input.trim().replace(/^\x60{3}(?:json)?\s*/i, '').replace(/\s*\x60{3}$/, ''));
  } catch {
    throw new Error('无法读取 JSON，请粘贴模型返回的完整数组，包括开头和结尾的方括号。');
  }
  if (Array.isArray(result?.answers)) result = result.answers;
  if (!Array.isArray(result) || result.length !== questions.length) {
    throw new Error(`需要 ${questions.length} 个答案，当前检测到 ${Array.isArray(result) ? result.length : 0} 个。漏答的位置请填空字符串。`);
  }
  if (result.some(value => !['string', 'number'].includes(typeof value) || String(value).length > 150)) {
    throw new Error('每道答案只允许数字或不超过 150 个字符的文字。');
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
