// 더미 모양만 빠르게 확인하는 시뮬레이션 (사이트 코드의 pickSlot을 그대로 옮김)
const fs = require('fs');
const src = fs.readFileSync('/home/user/saehyun9-oss.github.io/js/ending.js', 'utf8');
const FALL = eval(src.match(/const CYC_FALL = (\[[\s\S]*?\n\]);/)[1]);
const [N2, SPREAD, CEN, out, SP, PEN] = [+process.argv[2], +process.argv[3], +process.argv[4], process.argv[5], +process.argv[6], +process.argv[7]];
const CX = 728, CY = 434, R = 318, X0 = CX - R;
const rnd = (k) => { const x = Math.sin(k * 127.1 + 31.7) * 43758.5; return x - Math.floor(x); };
const rad = (d) => d * Math.PI / 180;
const pickVar = (i) => FALL[(i + Math.floor(i / FALL.length) * 5) % FALL.length];
const ringY = (x) => CY + Math.sqrt(Math.max(0, R * R - (x - R) ** 2)) - 4;
const surf = []; for (let x = 0; x <= 2 * R; x++) surf[x] = ringY(x);
const segMin = (a, b) => { let m = Infinity; for (let x = a; x <= b; x++) m = Math.min(m, surf[x]); return m; };
const placed = [];
const TOP = +process.argv[8] || 0.2;
// 목표 산: 꼭대기 평평한 곳(왼 -0.2R ~ 오 0.5R), 왼쪽 비탈은 원 벽 아래쪽까지 비스듬히, 오른쪽은 조금 더 가파르게
function pourT(x) {
  const u = (x - R) / R, top = CY - TOP * R;
  const L1 = -0.22, L0 = -0.86, R1 = 0.5, R0 = 0.97, yL0 = CY + 0.56 * R, yR0 = CY + 0.3 * R;
  const sm = (t) => t * t * (3 - 2 * t);
  if (u < L1) return top + (yL0 - top) * sm(Math.min(1, (L1 - u) / (L1 - L0)));
  if (u > R1) return top + (yR0 - top) * sm(Math.min(1, (u - R1) / (R0 - R1)));
  return top + Math.abs(u - 0.14) * 30;
}
function restAt(c, w, h) {
  const a = Math.max(0, (c - w / 2) | 0), b = Math.min(2 * R, (c + w / 2) | 0);
  const t1 = a + ((b - a) / 3) | 0, t2 = a + ((2 * (b - a)) / 3) | 0;
  const yL = segMin(a, t1), yM = segMin(t1, t2), yR = segMin(t2, b);
  const sorted = [yL, yM, yR].sort((p, q) => p - q), rest = sorted[1];
  const yc = rest - h * 0.2, hw = Math.sqrt(Math.max(0, R * R - (yc - CY) ** 2)) - 6;
  return { a, b, rest, yL, yR, ok: a >= R - hw && b <= R + hw, poke: Math.max(0, rest - sorted[0] - h * 0.75), hang: Math.max(0, sorted[2] - rest - h * 0.9) };
}
function pickSlot(i, w, h, pour) {
  let best = null, c;
  if (pour) {
    // 목표 산 모양(스케치)보다 가장 많이 모자란 곳으로 가요 → 아래부터 차오르며 스케치 모양으로 쌓임
    const lo = w / 2 + 8, hi = 2 * R - w / 2 - 8;
    for (let k = 0; k < 14; k++) {
      const cc = Math.round(lo + rnd(i * 17 + k) * (hi - lo)), q = restAt(cc, w, h);
      if (!q.ok) continue;
      const score = q.rest - pourT(cc) + rnd(i * 31 + k) * 10;
      if (!best || score > best.score) { best = q; best.score = score; best.c = cc; }
    }
  } else {
    const want = R + (rnd(i + 11) + rnd(i + 12) + rnd(i + 13) - 1.5) * 115;
    for (let dx = -60; dx <= 60; dx += 4) {
      const cc = Math.round(Math.max(w / 2 + 8, Math.min(2 * R - w / 2 - 8, want + dx))), q = restAt(cc, w, h);
      if (!q.ok) continue;
      const score = q.rest - Math.abs(dx) * 0.35 - q.poke * 1.5 - q.hang * 1.5;
      if (!best || score > best.score) { best = q; best.score = score; best.c = cc; }
    }
  }
  if (!best) return null;
  let sl = Math.atan((best.yR - best.yL) / (best.b - best.a + 1)) * 180 / Math.PI; sl = Math.max(-12, Math.min(12, sl * 0.45));
  const tilt = sl + (rnd(i + 21) * 2 - 1) * 4, yb = best.rest + h * 0.3, k = Math.tan(rad(tilt));
  for (let x = best.a; x <= best.b; x++) surf[x] = Math.min(surf[x], yb - h * 0.7 + (x - best.c) * k);
  return { x: X0 + best.c, y: yb - h / 2, a: tilt, w, h };
}
let miss = 0;
for (let i = 0; i < 150; i++) { const v = pickVar(i), f = v.fr[v.fr.length - 1]; const s = pickSlot(i, f[1], f[2], false); s ? placed.push(s) : miss++; }
for (let j = 0; j < N2; j++) { const i = 150 + j, v = pickVar(i), f = v.fr[v.fr.length - 1]; const s = pickSlot(i, f[1], f[2], true); s ? placed.push(s) : miss++; }
const top = Math.min(...surf);
console.log('top', Math.round(top), '(CY-', Math.round(CY - top), ') miss', miss);
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="700" height="700" viewBox="${X0 - 20} ${CY - R - 20} ${2 * R + 40} ${2 * R + 40}"><rect x="0" y="0" width="2000" height="2000" fill="#2f2d29"/><circle cx="${CX}" cy="${CY}" r="${R}" fill="none" stroke="#c9573a" stroke-width="4"/>${placed.map((p, k) => `<rect x="${-p.w / 2}" y="${-p.h / 2}" width="${p.w}" height="${p.h * 0.7}" fill="${['#8fb8cb', '#dc9a5e', '#c9573a', '#7389b8'][k % 4]}" opacity=".85" transform="translate(${p.x} ${p.y}) rotate(${p.a})"/>`).join('')}<line x1="${X0}" x2="${X0 + 2 * R}" y1="${CY - 0.2 * R}" y2="${CY - 0.2 * R}" stroke="#fff" stroke-dasharray="6 6"/></svg>`;
fs.writeFileSync(out + '.svg', svg);
