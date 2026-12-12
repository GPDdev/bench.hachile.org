// A static field of sampled curves. Only redraw when its box or the theme changes.
export function drawLandscape() {
  const canvas = document.getElementById('landscape');
  const { width, height } = canvas.getBoundingClientRect();
  if (!width || !height) return;
  const dark = document.documentElement.dataset.theme === 'dark';
  const ratio = Math.min(devicePixelRatio || 1, 2);
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  const ctx = canvas.getContext('2d');
  ctx.scale(ratio, ratio);
  const palette = ctx.createLinearGradient(0, 0, width, 0);
  const stops = dark
    ? ['#6399ff', '#58cbff', '#4085ff', '#7e93ff', '#6892ff']
    : ['#7da2ff', '#579bff', '#154bff', '#656afa', '#1761fc'];
  [0, .29, .54, .78, 1].forEach((x, i) => palette.addColorStop(x, stops[i]));

  const bell = x => Math.exp(-x * x);
  function ridge(x, depth) {
    const peak = .64 - depth * .16;
    const back = .19 * bell((x - .27 - .2 * depth) / .13);
    const summit = (.54 - depth * .27) * bell((x - peak) / (.12 + .09 * depth));
    const shoulder = (.27 + .33 * depth) * bell((x - 1.01 + .13 * depth) / .16);
    const ripple = .059 * Math.sin(15 * x + 5 * depth) + .038 * Math.cos(21 * x - 4 * depth);
    return .665 + .39 * depth - back - summit - shoulder + ripple;
  }
  ctx.strokeStyle = palette;
  ctx.fillStyle = palette;
  const rows = 83;
  const columns = Math.round(width / 4);
  for (let i = 0; i < rows; i++) {
    const depth = i / (rows - 1);
    const opacity = Math.sin(Math.PI * (.08 + depth * .9));
    ctx.beginPath();
    for (let j = 0; j <= columns; j++) {
      const t = j / columns;
      const x = t + depth * .095 * Math.sin(Math.PI * t);
      ctx.lineTo(x * width, ridge(x, depth) * height);
    }
    ctx.globalAlpha = (.13 + .27 * opacity) * (dark ? .78 : 1);
    ctx.lineWidth = .64;
    ctx.stroke();
    ctx.beginPath();
    for (let j = 0; j <= columns; j++) {
      const t = j / columns;
      const x = t + depth * .095 * Math.sin(Math.PI * t);
      const y = ridge(x, depth) * height;
      const radius = .6 + opacity * .35;
      ctx.moveTo(x * width + radius, y);
      ctx.arc(x * width, y, radius, 0, Math.PI * 2);
    }
    ctx.globalAlpha = .36 + .47 * opacity;
    ctx.fill();
  }

  ctx.globalAlpha = 1;
  const color = dark ? '#88b3ff' : '#3268fa';
  for (const [x, d] of [[.34, .32], [.635, .05], [.85, .57]]) {
    const y = ridge(x, d) * height;
    ctx.beginPath();
    ctx.setLineDash([2, 4]);
    ctx.lineWidth = 1;
    ctx.strokeStyle = color + '88';
    ctx.moveTo(x * width, y);
    ctx.lineTo(x * width, height);
    ctx.stroke();
    ctx.setLineDash([]);
    for (const [r, c] of [[11, color + '28'], [6, dark ? '#14244c' : '#ffffff'], [4, color]]) {
      ctx.beginPath();
      ctx.fillStyle = c;
      ctx.arc(x * width, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
