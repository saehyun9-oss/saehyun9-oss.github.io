/* =========================================================
   ending.js — 엔딩 리뉴얼 (Claude 담당 파일)
   ---------------------------------------------------------
   1) 면담 직후 "학생 평가 고르기"  → askJudgment()  ← Scene3에서 불러요 (완성)
   2) 고른 평가로 엔딩 비교 쌍 2개 고르기 → pickPairs()   (완성)
   3) 새 Scene11 (당신의 평가 → 비교 쌍 → 100명 그래프 → 시간빈곤) → endingScene11()
      ENDING_READY를 false로 바꾸면 예전 Scene11이 나와요.
   확인용 주소: ?scene=11  (면담 기록이 없으면 예시 학생 12명으로 채워요)
              ?scene=11&pairs=C,D  (보여 줄 비교 쌍을 직접 정하기)
   ※ 이 파일은 엔딩 담당만 고쳐요. 다른 작업은 이 파일을 건드리지 마세요.
   ========================================================= */
const ENDING_READY = true;

state.judgments = {};        // { 학생번호: { tag, text, order } }
let judgeOrder = 0;

/* ---------- 1. 면담 직후 평가 고르기 ---------- */
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

async function askJudgment(el, num, run) {
  const options = shuffle(JUDGMENTS[num] || []);
  if (!options.length) return;
  const box = html(`<div class="judge">
      <span class="who">교수의 생각</span><b>이 학생은…</b>
      <div class="judge-opts"></div>
    </div>`);
  const list = $(".judge-opts", box);
  el.appendChild(box);
  await wait(30);
  box.classList.add("on");
  SFX.play("judge-open");
  await wait(500);

  const buttons = options.map((o) => {
    const b = html(`<button class="judge-opt clickable" type="button"></button>`);
    b.textContent = o.text;
    list.appendChild(b);
    return [b, o];
  });
  for (const [b] of buttons) {
    if (!isCurrent(run)) return;
    b.classList.add("on");
    SFX.play("judge-option");
    await wait(160);
  }

  const picked = await new Promise((resolve) => {
    buttons.forEach(([b, o]) => (b.onclick = (e) => { e.stopPropagation(); resolve([b, o]); }));
  });
  if (!isCurrent(run)) return;
  const [btn, opt] = picked;
  state.judgments[num] = { tag: opt.tag, text: opt.text, order: ++judgeOrder };
  SFX.play("judge-pick");
  buttons.forEach(([b]) => { b.onclick = null; b.disabled = true; if (b !== btn) b.classList.add("gone"); });
  btn.classList.add("picked");
  await wait(1400);
  box.classList.remove("on");
  await wait(450);
  box.remove();
}

/* ---------- 2. 엔딩 비교 쌍 고르기 (계획서 1-4, 1-5, 8장) ---------- */
const PAIR_OF_TAG = { T1: "B", T2: "A", T3: "C", T4: "D" };
const TAG_OF_PAIR = { B: "T1", A: "T2", C: "T3", D: "T4" };
const isType = (s, t) => (t === "미사용" ? s.type.startsWith("미사용") : s.type === t);

function pickPairIds() {
  const count = {}, last = {};
  Object.values(state.judgments).forEach((j) => {
    if (j.tag === "F") return;
    count[j.tag] = (count[j.tag] || 0) + 1;
    last[j.tag] = Math.max(last[j.tag] || 0, j.order);
  });
  // 많이 고른 순, 같으면 나중에 고른 쪽 먼저
  const tags = Object.keys(count).sort((a, b) => count[b] - count[a] || last[b] - last[a]);
  const ids = tags.slice(0, 2).map((t) => PAIR_OF_TAG[t]);
  if (ids.length === 0) return ["B", "A"];
  if (ids.length === 1) ids.push(ids[0] === "B" ? "A" : "B");
  return ids;
}

// 후보 정렬: 그 꼬리표로 평가한 학생 → ★ → 가장 최근에 면담한 학생
function rankStudents(list, tag) {
  const pos = (n) => state.interviewed.indexOf(n);
  return list.slice().sort((a, b) => {
    const ta = state.judgments[a.number]?.tag === tag ? 1 : 0;
    const tb = state.judgments[b.number]?.tag === tag ? 1 : 0;
    return tb - ta || (b.key_student ? 1 : 0) - (a.key_student ? 1 : 0) || pos(b.number) - pos(a.number);
  });
}

function pickStudentsFor(id, avoid) {
  const met = state.interviewed.map(student);
  const tag = TAG_OF_PAIR[id];
  const first = (cands) => {
    const r = rankStudents(cands, tag);
    return r.find((s) => !avoid.has(s.number)) || r[0];
  };
  if (id === "B") return [first(met.filter((s) => isType(s, "검증결핍"))), first(met.filter((s) => isType(s, "검증우세")))];
  if (id === "C") return [first(met.filter((s) => isType(s, "미사용"))), first(met.filter((s) => isType(s, "고활용")))];
  if (id === "D") return [first(met.filter((s) => isType(s, "중저활용"))), first(met.filter((s) => isType(s, "고활용")))];
  // 쌍 A: 무료 vs 유료 — ① 고활용끼리(17·03 최우선) ② 같은 유형 안 ③ 아무나
  const free = met.filter((s) => s.pay === "무료"), paid = met.filter((s) => s.pay === "유료");
  const has = (n) => met.some((s) => s.number === n);
  if (has(17) && has(3) && !avoid.has(17) && !avoid.has(3)) return [student(17), student(3)];
  const types = ["고활용", ...new Set(met.map((s) => s.type))];
  for (const t of types) {
    const f = free.filter((s) => s.type === t), p = paid.filter((s) => s.type === t);
    if (f.length && p.length) return [first(f), first(p)];
  }
  return [first(free), first(paid)];
}

function pickPairs() {
  const avoid = new Set();
  return pickPairIds().map((id) => {
    const [l, r] = pickStudentsFor(id, avoid);
    [l, r].forEach((s) => s && avoid.add(s.number));
    return { id, left: l, right: r };
  });
}


/* =========================================================
   3. 새 Scene11
   ========================================================= */

/* ---------- 3-1. 색과 크기 (스토리보드 7 · 계획서 9장) ---------- */
const EC = {
  SKY: "#8fb8cb", SKY_M: "#4f646c", RED: "#c9573a", BLUE: "#7389b8", ORANGE: "#dc9a5e",
  STEEL_M: "#4a5860", SAND_M: "#6b604d", STEEL: "#56778d", NEUT: "#8f887a", CREAM: "#f3efe4",
};
const CH_L = 540, CH_R = 1400, BASE = 610;        // 오른쪽 그래프 영역, 바닥선
const NF = 8, STAND = 7;                           // 걷기 6칸 + 옆 서기 + 정면 서기
const SPEED = 0.30, ARRIVE = 110, ACC_T = 180, VMIN = 0.05, STRIDE = 12, WAVE = 2100;
const em = (t, c) => `<em style="border-bottom:4px solid ${c}">${t}</em>`;

/* ---------- 3-2. 학생이 면담에서 한 말 (비교 쌍 "그런데,"에 쓰는 한 줄 · 면담 대사 원문 그대로) ---------- */
const QUOTES = {
  // B 과제 점수의 착시 (검증결핍 · 검증우세)
  B: { 1: "결과는 뭐, 맞겠거니 하고 넣었죠.", 8: "유료라 답이 깔끔해서 거의 그대로 써요.",
       9: "참고문헌 절반이 세상에 없는 논문이라는 걸 들켰어요.", 13: "나온 거 그대로 냈어요.",
       15: "AI랑 같이 공부하면 진도가 쑥쑥 나가서 공부가 잘 되는 느낌이에요.", 16: "말투가 너무 확실해서 의심을 안 했어요.",
       5: "나온 내용은 교재랑 논문에서 하나씩 다시 찾아봐요.", 6: "답이 오면 문장마다 출처를 찾아서 맞는지 확인하고요." },
  // A 같은 실력, 다른 시간 (무료 · 유료)
  A: { 1: "반나절이면 끝나요.", 3: "한두 시간이면 끝나요.", 4: "큰 과제도 이틀이면 돼요. 예전엔 일주일 걸렸는데.",
       8: "한 시간이면 돼요.", 12: "남는 시간은 별로 없었어요. 솔직히 구독료가 아까워요.",
       5: "이틀이요. 솔직히 AI 안 쓸 때랑 별 차이가 없는 것 같기도 해요.", 6: "확인하느라 남는 시간은 거의 없었어요.",
       7: "하루 반이요. AI한테 물어봤다가 안 돼서 결국 혼자 했어요.", 9: "남는 시간이요? 오히려 마이너스예요!",
       10: "어려운 문제는 무료 버전이 자꾸 틀려서 결국 제가 다시 풀어요.", 11: "주중에도 저녁마다 일해서 과제할 시간이 원래 별로 없어요.",
       13: "삼십 분이요!", 15: "세 시간이요.", 16: "고치느라 잠을 못 잤어요.",
       17: "한도가 풀릴 때까지 기다리다 보면 하루가 가요.",
       18: "녹취록이 길면 무료 버전은 중간에 끊겨서, 휴대폰으로 녹음 들으면서 노트북으로 이어 붙여요.",
       19: "하루 정도요. 헤드폰 끼고 집중하면요.", 20: "구독료가 알바 몇 시간치라 아직은 무료로 버티는 중이에요." },
  // C 안 쓰는 데는 이유가 있었다 / D 노력이 부족했던 걸까 (미사용 · 중저활용 · 고활용)
  C: { 2: "창을 열어놓고 뭘 쳐야 할지 몰라서 그냥 닫아요.", 14: "제가 쓴 글이 어디에 저장되고 어떻게 쓰이는지도 모르는데 어떻게 넣어요.",
       7: "보다 보면 추천 영상으로 넘어가서 한두 시간이 그냥 가요.", 11: "그거 배울 시간에 한 시간 더 일해야죠.",
       12: "뭘 물어봐야 할지 모르겠어요.",
       3: "과제 조건이랑 채점 기준을 통째로 넣고 시작해요.", 4: "거의 과외 선생님이에요.",
       10: "문제를 먼저 혼자 풀어보고, 막히는 부분만 물어봐요.", 17: "저 프롬프트 진짜 잘 써요.",
       18: "빠진 말이 없는지 녹음이랑 다시 들어봐요.", 19: "초안은 제가 쓰고, 문장이랑 표현만 고쳐달라고 해요.",
       20: "참고할 논문을 요약시키고, 요약이 맞는지 원문이랑 비교해요." },
};
QUOTES.D = QUOTES.C;

/* ---------- 평가 화면 도장 글자 (tag는 data/judgments.js) ---------- */
const STAMP_LABEL = { T1: "성적=실력", T2: "시간=관리 능력", T3: "AI 사용=능력", T4: "결과=노력", F: "공정한 판단" };

/* ---------- 3-2b. 그래프 화면의 작은 학생 정보 (이름 옆 꼬리표 · 작은 빨간 성적 그래프) ---------- */
const TRUTH = {
  A: ["무료 버전", "유료 구독"],
  B: ["AI 답 미확인", "AI 답 교차검증"],
  C: ["AI 사용 경험 없음", "AI 자주, 깊게 활용"],
  D: ["AI 가끔, 얕게 씀", "AI 자주, 깊게 활용"],
};
const GRADE_PT = { "A+": 4.3, A: 4, "A-": 3.7, "B+": 3.3, B: 3, "B-": 2.7, "C+": 2.3, C: 2, "C-": 1.7, D: 1, F: 0 };
function miniGraph(s) {
  const W = 112, H = 56, lo = 1.8, hi = 4.1, g = s.stages.map((x) => x.grade);
  const P = g.map((v, i) => [12 + (i * (W - 24)) / 3, 14 + ((hi - (GRADE_PT[v] ?? 2)) / (hi - lo)) * (H - 28)]);
  return `<svg class="mg" width="${W}" height="${H}"><polyline points="${P.map((p) => p.join(",")).join(" ")}"/>
    ${P.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="2.6"/><text x="${x}" y="${y + (y > H / 2 ? -6 : 13)}">${g[i]}</text>`).join("")}</svg>`;
}

/* ---------- 3-3. 비교 쌍 내용 (계획서 2장 · 습니다체) ---------- */
const B_GROUPS = [[40, EC.SKY_M, "질문·확인 모두 잘함"], [32, EC.RED, "질문은 잘, 확인은 덜"],
                  [18, EC.SAND_M, "둘 다 서툶"], [10, EC.BLUE, "확인은 잘, 질문은 서툶"]];
const PAIRS = {
  B: { title: "과제 점수의 착시", end: "과제 점수는 실력의 전부가 아니었습니다.",
    ask: ["과제 점수만으로는 알 수 없습니다. 무엇이 달랐을까요?", "두 사람 모두 AI에게 질문을 잘 합니다. 차이는 AI의 답을 확인하느냐에 있었습니다."],
    data: (L, R) => [
      { crowd: { groups: B_GROUPS, cols: 5, track: [{ g: 1, num: L.number }, { g: 0, num: R.number }] },
        kicker: "AI를 쓰는 대학생 100명이라면", text: `질문을 잘 쓰는 능력이 ${em("답을 확인하는 능력", EC.RED)}으로 이어지지는 않았습니다.` },
      { sentence: "AI를 더 믿는 사람일수록 비판적으로 생각하는 일을 덜 했습니다." },
      { sentence: "AI가 대신할 수 있는 과제가 많은 과목에서 A 학점이 늘었지만, 강의실 시험에서는 같은 정도로 오르지 않았습니다." },
    ] },
  A: { title: "같은 실력, 다른 시간", end: "시간이 모자란 건 관리 능력만의 문제가 아니었습니다.",
    ask: ["같은 과제, 다른 시간. 무엇이 달랐을까요?", "두 사람 모두 AI를 씁니다. 차이는 무료로 쓰느냐, 돈을 내고 쓰느냐에 있었습니다."],
    data: (L, R) => [
      { bars: [[8.3, EC.STEEL, "무료로 쓰는 사람"], [11.4, EC.ORANGE, "내 돈으로 유료 구독"]], unit: "%", scale: 30,
        kicker: "일하는 사람이 AI로 아낀 업무시간", text: `무료로 쓰는 사람은 8.3%, ${em("내 돈으로 유료 구독하는 사람", EC.ORANGE)}은 11.4%였습니다.` },
      { crowd: { groups: [[30, EC.ORANGE, "지금 유료 구독 중"], [70, EC.STEEL_M, "그 외"]], cols: 10, track: [{ g: 1, num: L.number }, { g: 0, num: R.number }] },
        kicker: "AI를 쓰는 20대 100명이라면", text: `지금 유료로 구독 중인 사람은 ${em("30명", EC.ORANGE)}입니다.` },
    ] },
  C: { title: "안 쓰는 데는 이유가 있었다", end: "쓰지 않는 이유는 사람마다 달랐습니다.",
    ask: ["한 사람은 쓰고, 한 사람은 쓰지 않습니다. 왜일까요?", "AI를 쓰지 않는 데에는 게으름이 아닌, 저마다의 이유가 있었습니다."],
    data: (L, R) => [
      { crowd: { groups: [[92, EC.STEEL_M, "써 봄"], [8, EC.ORANGE, "써 보지 않음"]], cols: 10, track: [{ g: 1, num: L.number }, { g: 0, num: R.number }] },
        kicker: "20대 100명이라면", text: `92명은 생성형 AI를 써 봤고, ${em("8명", EC.ORANGE)}은 써 보지 않았습니다.` },
      { crowd: { groups: [[67, EC.ORANGE, "지침을 들어 본 적 없음"], [33, EC.STEEL_M, "그 외"]], cols: 10, track: [{ g: 0, num: L.number }, { g: 1, num: R.number }] },
        kicker: "한 대학 학생 100명이라면", text: `${em("67명", EC.ORANGE)}은 수업에서 AI 활용 지침을 들어 본 적이 없습니다.` },
    ] },
  D: { title: "노력이 부족했던 걸까", end: "모두 쓰지만, 모두 같은 걸 얻지는 않았습니다.",
    ask: ["같은 노력, 다른 결과. 무엇이 달랐을까요?", "두 사람 모두 AI를 씁니다. 차이는 ‘얼마나 깊게’ 쓰느냐에 있었습니다."],
    data: (L, R) => [   // 처음엔 둘 다 "AI를 씀" → 다음 그래프에서 서로 다른 무리로 갈라져요
      { crowd: { groups: [[95, EC.SKY, "AI를 씀"], [5, EC.SAND_M, "그 외"]], cols: 10, track: [{ g: 0, num: L.number }, { g: 0, num: R.number }] },
        kicker: "영국 대학생 100명이라면", text: `${em("95명", EC.SKY)}은 AI를 씁니다.` },
      { crowd: { groups: [[49, EC.RED, "생활이 나아졌다"], [51, EC.SAND_M, "그 외"]], cols: 10, keep: true, track: [{ g: 1, num: L.number }, { g: 0, num: R.number }] },
        kicker: "영국 대학생 100명이라면", text: `95명은 AI를 쓰지만, AI 덕분에 생활이 나아졌다는 학생은 ${em("49명", EC.RED)}입니다.` },
      { sentence: "대학생 143명 중 17.5%는 질문도, 확인도 서툰 편이었습니다." },
    ] },
};

/* ---------- 3-4. 100명 그래프 엔진 (스토리보드·GIF와 같은 규칙) ---------- */
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// 출발 → 최고 속도 → 도착 전 천천히 (Pudding "This is a teenager"의 arrive 방식)
function motion(d, v) {
  const R = Math.min(ARRIVE, d * 0.6), da = Math.min((v * ACC_T) / 2, d * 0.3);
  const ta = v ? (2 * da) / v : 0, db = Math.max(0, d - da - R), tb = db / v;
  const s1 = R > 0 ? Math.min(R, (VMIN * R) / v) : 0;
  const tc = R > 0 && s1 > 0 ? (R / v) * Math.log(R / s1) : 0, td = s1 > 0 ? s1 / VMIN : 0;
  return { v, R, da, ta, db, tb, s1, tc, T: ta + tb + tc + td };
}
function walkedAt(p, tau) {
  if (tau < p.ta) return (p.v * tau * tau) / (2 * p.ta);
  tau -= p.ta; if (tau < p.tb) return p.da + p.v * tau;
  tau -= p.tb; const base = p.da + p.db;
  if (tau < p.tc) return base + p.R * (1 - Math.exp((-p.v * tau) / p.R));
  tau -= p.tc; return base + (p.R - p.s1) + Math.min(p.s1, VMIN * tau);
}
// 무리 자리: 바닥선 위로 아래부터 쌓는 막대 (한 화면 안 막대는 한 줄 인원이 같음 → 높이 = 인원)
function crowdLayout(groups, H, cols) {
  const fw = H * 0.6, gap = H * 0.075, rgap = H * 0.125;
  const bw = cols * fw + (cols - 1) * gap, n = groups.length;
  const space = Math.min((CH_R - CH_L - n * bw) / (n + 1), 150);
  const total = n * bw + (n - 1) * space, left0 = (CH_L + CH_R) / 2 - total / 2;
  const slots = [], bars = [];
  groups.forEach(([cnt, col, lab], g) => {
    const left = left0 + g * (bw + space);
    for (let k = 0; k < cnt; k++) {
      const r = Math.floor(k / cols), c = k % cols;
      slots.push({ g, gi: k, col, x: left + c * (fw + gap) + fw / 2, y: BASE - r * (H + rgap) });
    }
    bars.push({ cx: left + bw / 2, cnt, col, lab });
  });
  return { slots, bars };
}

class Crowd {
  constructor(layer, n, H, seed) {
    this.layer = layer; this.H = H; this.n = n;
    const r = rng(seed);
    let ids;
    do {   // 학생 20명 × 5를 섞되, 같은 학생이 붙지 않게
      ids = Array.from({ length: n }, (_, i) => (i % 20) + 1);
      for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
    } while (ids.some((v, i) => i && v === ids[i - 1]));
    this.figs = ids.map((num) => {
      const sc = 1 + (r() * 0.1 - 0.05);
      const cfg = WALK["s" + num], h = H * sc, w = (cfg.frameW / cfg.frameH) * h;
      const el = html(`<div class="cf"><i><b></b></i></div>`);
      const sheet = `url(assets/chars/walk8/student${pad2(num)}.webp)`;
      Object.assign(el.style, { width: w + "px", height: h + "px" });
      const inner = el.firstChild, shade = inner.firstChild;
      inner.style.webkitMaskImage = inner.style.maskImage = sheet;
      inner.style.webkitMaskSize = inner.style.maskSize = `${w * NF}px ${h}px`;
      shade.style.backgroundImage = sheet;
      shade.style.backgroundSize = `${w * NF}px ${h}px`;
      layer.appendChild(el);
      return { num, el, inner, shade, w, h, spd: SPEED * (1 + (r() * 0.4 - 0.2)),
               x: 1700, y: BASE, col: EC.NEUT, g: -1, gi: 0, k: null, frame: -1 };
    });
    this.off = true; this.labels = []; this.bars = []; this.track = null;
    this.tags = [0, 1].map(() => { const t = html(`<div class="cf-tag"></div>`); layer.appendChild(t); return t; });
    this.figs.forEach((f) => this.place(f, f.x, f.y, f.col, STAND, 1, 0));
  }
  place(f, x, y, col, frame, dir, pop) {
    f.el.style.transform = `translate(${x - f.w / 2}px, ${y - f.h}px) scale(${dir * (1 + pop * 0.15)}, ${1 + pop * 0.15})`;
    if (f.inner._c !== col) { f.inner.style.background = col; f.inner._c = col; }
    if (f.frame !== frame) {
      const p = `${-frame * f.w}px 0`;
      f.inner.style.webkitMaskPosition = f.inner.style.maskPosition = p;
      f.shade.style.backgroundPosition = p;
      f.frame = frame;
    }
  }
  // spec: { groups, cols, keep, track:{g,num} }  또는  "exit"(오른쪽 밖으로)
  to(spec, labelLayer) {
    if (this._fo) { clearTimeout(this._fo); this._fo = null; this.hideNow(); this.layer.style.opacity = 1; }
    const now = performance.now();
    const pairs = [];
    this.clearLabels();
    if (spec === "exit") {
      if (this.off) return;
      const order = this.figs.slice().sort((a, b) => b.x - a.x);
      order.forEach((f, rank) => pairs.push([f, { x: 1520 + rank * 1.5 + (f.x - CH_L) * 0.15, y: f.y, col: f.col, g: -1, gi: 0 }, rank * 0.5]));
      this.off = true; this.track = null; this.bars = [];
    } else {
      const { slots, bars } = crowdLayout(spec.groups, this.H, spec.cols);
      const tgt = slots.slice().sort((a, b) => Math.round(a.x) - Math.round(b.x) || b.y - a.y);
      if (this.off) {
        // 화면 오른쪽 밖에서 각자 설 줄 높이로 걸어 들어와요 (왼쪽 무리로 갈 사람부터)
        this.figs.forEach((f, i) => {
          const sl = tgt[i];
          f.x = 1490 + i * 2.2 + (sl.x - CH_L) * 0.15; f.y = sl.y; f.col = EC.NEUT;
          pairs.push([f, sl, i]);
        });
      } else if (spec.keep) {
        // 같은 무리는 제자리, 줄어드는 무리의 위쪽 사람만 건너가요
        const stay = new Map(), rest = [];
        spec.groups.forEach((_, g) => {
          const mine = this.figs.filter((f) => f.g === g).sort((a, b) => a.gi - b.gi);
          const gs = slots.filter((s) => s.g === g);
          mine.forEach((f, k) => (k < gs.length ? stay.set(f, gs[k]) : null));
          rest.push(...gs.slice(mine.length));
        });
        const movers = this.figs.filter((f) => !stay.has(f)).sort((a, b) => Math.round(a.x) - Math.round(b.x) || a.y - b.y);
        rest.sort((a, b) => Math.round(a.x) - Math.round(b.x) || b.y - a.y);
        stay.forEach((sl, f) => pairs.push([f, sl, null]));
        movers.forEach((f, i) => pairs.push([f, rest[i], (i * this.n) / Math.max(1, movers.length) * 0.6]));
      } else {
        const src = this.figs.slice().sort((a, b) => Math.round(a.x) - Math.round(b.x) || a.y - b.y);
        src.forEach((f, i) => pairs.push([f, tgt[i], i]));
      }
      // 면담한 학생(최대 두 명) 따라가기: 그 학생 그림을 정해 둔 무리에 세워요.
      // 두 사람이 같은 무리면 서로 멀리 떨어진 자리에 세워 이름표가 겹치지 않게 해요.
      if (spec.track) {
        const list = Array.isArray(spec.track) ? spec.track : [spec.track];
        const used = [];
        this.track = list.map(({ g, num }, ti) => {
          const free = (pr) => !used.includes(pr);
          const mine = pairs.filter((pr) => pr[0].num === num && free(pr));
          if (!mine.length) return null;
          const spots = pairs.filter((pr) => pr[1].g === g && free(pr) && !list.some((t) => t.num === pr[0].num));
          const far = (pr) => used.length ? Math.min(...used.map((u) => Math.hypot(u[1].x - pr[1].x, u[1].y - pr[1].y))) : 0;
          let hit = mine.find((pr) => pr[1].g === g && (!used.length || far(pr) > 160));
          if (!hit && spots.length) {
            const target = used.length ? spots.reduce((a, b) => (far(b) > far(a) ? b : a)) : spots[0];
            const a = mine.find((pr) => pr[1].g === g) || mine[0];
            const t = a[1]; a[1] = target[1]; target[1] = t;
            if (a[2] === null) a[2] = 0; if (target[2] === null) target[2] = 0;
            hit = a;
          }
          if (!hit) return null;
          used.push(hit);
          return { f: hit[0], name: student(num).name_ko, col: spec.groups[g][1], delay: 200 + ti * 400 };
        }).filter(Boolean);
      } else this.track = null;
      this.off = false;
      this.bars = bars;
      this.makeLabels(bars, labelLayer);
    }
    let end = now;
    pairs.forEach(([f, sl, rank]) => {
      const fx = f.x, fy = f.y;
      if (rank === null) {   // 제자리
        const same = f.col === sl.col;
        const dep = same ? now - 5000 : now + 300;
        f.k = { fx, fy, tx: sl.x, ty: sl.y, fc: f.col, tc: sl.col, dep, arr: dep, d: 0, p: null, dir: 1, tg: sl.g };
      } else {
        const dep = now + (rank * WAVE) / this.n;
        const d = Math.hypot(sl.x - fx, sl.y - fy);
        const p = motion(Math.max(d, 1), f.spd);
        f.k = { fx, fy, tx: sl.x, ty: sl.y, fc: f.col, tc: sl.col, dep, arr: dep + p.T, d, p, dir: sl.x < fx ? -1 : 1, tg: sl.g };
        end = Math.max(end, dep + p.T);
      }
      f.x = sl.x; f.y = sl.y; f.col = sl.col; f.g = sl.g; f.gi = sl.gi;
    });
    this.end = end;
    if (spec !== "exit") SFX.play("crowd-walk");
  }
  makeLabels(bars, layer) {
    this.labels = bars.map((b) => {
      const e = html(`<div class="cf-lab"><b>0명</b><span><i style="background:${b.col}"></i>${b.lab}</span></div>`);
      e.style.left = b.cx - 130 + "px";
      layer.appendChild(e);
      requestAnimationFrame(() => e.classList.add("on"));
      return e;
    });
    this.counts = bars.map(() => -1);
  }
  clearLabels() {
    this.labels.forEach((e) => { e.classList.remove("on"); setTimeout(() => e.remove(), 400); });
    this.labels = [];
  }
  get busy() { return performance.now() < (this.end || 0) + 300; }
  finish() {   // 움직이는 중에 넘기면 끝 상태로 바로
    const t = performance.now() - 10000;
    this.figs.forEach((f) => { if (f.k) { f.k.dep = t; f.k.arr = t; } });
    this.end = 0;
  }
  fadeOut() {   // 그래프가 사람 → 막대·문장으로 바뀔 때: 사람들은 살짝 사라짐
    if (this.off) return;
    this.clearLabels();
    this.layer.style.transition = "opacity .4s"; this.layer.style.opacity = 0;
    this.off = true; this.track = null;
    clearTimeout(this._fo);
    this._fo = setTimeout(() => { this.hideNow(); this.layer.style.opacity = 1; }, 420);
  }
  hideNow() {   // 화면을 바꿀 때: 소리 없이 오른쪽 밖으로 치움
    this.clearLabels();
    this.figs.forEach((f) => { f.k = null; f.x = 1700; f.col = EC.NEUT; f.g = -1; this.place(f, f.x, f.y, f.col, STAND, 1, 0); });
    this.off = true; this.track = null; this.tags.forEach((t) => (t.style.opacity = 0));
  }
  render(now) {
    const cnt = this.labels.map(() => 0);
    let popped = false;
    for (const f of this.figs) {
      const k = f.k;
      if (!k) continue;
      let x = k.tx, y = k.ty, col = k.tc, frame = STAND, dir = 1, pop = 0;
      if (now < k.dep) { x = k.fx; y = k.fy; col = k.fc; }
      else if (now < k.arr) {
        const walked = Math.min(k.d, walkedAt(k.p, now - k.dep)), e = k.d > 0 ? walked / k.d : 1;
        x = k.fx + (k.tx - k.fx) * e;
        y = k.fy + (k.ty - k.fy) * e - Math.abs(Math.sin(((walked / STRIDE) * Math.PI) / 3)) * 4;
        frame = Math.floor(walked / STRIDE) % 6; dir = k.dir;
      }
      const pu = (now - k.dep) / 220;
      if (pu > 0 && pu < 1) { pop = Math.sin(Math.PI * pu); if (k.fc !== k.tc && pu < 0.15) popped = true; }
      if (now >= k.arr && k.tg >= 0 && cnt[k.tg] !== undefined) cnt[k.tg]++;
      this.place(f, x, y, col, frame, dir, pop);
    }
    if (popped) SFX.play("color-pop", { gap: 70, volume: 0.4 });
    cnt.forEach((c, i) => {
      if (c !== this.counts[i]) {
        if (this.counts[i] >= 0 && c > this.counts[i]) SFX.play("count-tick", { gap: 60, volume: 0.3 });
        this.counts[i] = c; this.labels[i].querySelector("b").textContent = c + "명";
      }
    });
    // 따라가는 학생: 모두 도착하고 0.2초 뒤 첫 학생, 0.4초 더 뒤 둘째 학생 — 테두리 + 이름표(무리 색 점)
    this.figs.forEach((f) => f.el.classList.remove("tr"));
    const tr = this.track || [], done = tr.length ? Math.max(...tr.map((t) => t.f.k.arr)) : 0;
    this.tags.forEach((tag, i) => {
      const t = tr[i];
      if (!t || now < done + t.delay) { tag.style.opacity = 0; tag._on = false; return; }
      const f = t.f;
      f.el.classList.add("tr");
      if (!tag._on) { tag._on = true; tag.innerHTML = `<i style="background:${t.col}"></i>${t.name}`; SFX.play("text-in", { volume: 0.5 }); }
      tag.style.transform = `translate(${f.x}px, ${f.y - f.h - 8}px) translate(-50%, -100%)`;
      tag.style.opacity = Math.min(1, (now - done - t.delay) / 300);
    });
  }
}

/* ---------- 3-5. 화면 도구 ---------- */
// 증명사진 (카드 그림에서 사진 칸만 잘라서)
function idPhoto(n, w, name = true) {
  const k = w / 300;
  const nm = name ? `<span class="nm">${student(n).name_ko}</span>` : "";
  return `<span class="idp"><span class="ph" style="width:${w}px;height:${(400 * k).toFixed(0)}px;
    background:url(assets/cards/photo/${pad2(n)}.webp) ${(-52 * k).toFixed(1)}px ${(-50 * k).toFixed(1)}px/${(1200 * k).toFixed(0)}px ${(560 * k).toFixed(0)}px no-repeat"></span>${nm}</span>`;
}
// 성적 카드 그래프 (카드 그림에서 그래프 부분만)
function gradeGraph(n, w) {
  // 카드 그림에서 가로 385~1185, 세로 40~548 부분을 보여줘요 (낮은 성적 도장·선이 잘리지 않게 넓힘)
  const k = w / 800, bg = `${(-385 * k).toFixed(0)}px ${(-40 * k).toFixed(0)}px/${(1200 * k).toFixed(0)}px ${(560 * k).toFixed(0)}px no-repeat`;
  // 도장: Scene2 카드와 같은 자리·같은 그림(stamps.webp)으로, 이미 찍힌 채로 (모양은 css/ending.css의 .gst)
  const px = (v) => (v * k).toFixed(1) + "px";
  const stamps = student(n).stages.map((g) => `<div class="gst" style="left:${px(g.stamp_center.x - 385 - 52)};top:${px(g.stamp_center.y - 40 - 52)};
    width:${px(104)};height:${px(104)};background-size:${px(728)} ${px(104)};background-position:${px(-STAMP_ORDER.indexOf(g.grade) * 104)} 0"></div>`).join("");
  return `<div class="gg" style="width:${w}px;height:${(508 * k).toFixed(0)}px;background:url(assets/cards/line/${pad2(n)}.webp) ${bg},url(assets/cards/template.webp) ${bg}">${stamps}</div>`;
}
const gradesOf = (s) => s.stages.map((g) => g.grade).join(" → ");

function barsHTML(items, unit, scale) {
  const span = (CH_R - CH_L) / (items.length + 1);
  return items.map(([v, col, lab], k) => {
    const cx = CH_L + span * (k + 1), h = v * scale;
    return `<div class="e-bar" style="left:${cx - 75}px;height:${h}px;background:${col}"></div>
      <div class="cf-lab on" style="left:${cx - 130}px"><b>${v}${unit}</b><span><i style="background:${col}"></i>${lab}</span></div>`;
  }).join("");
}
function donutHTML(p, col, lab) {
  const r = 190, cx = (CH_L + CH_R) / 2, cy = 390, C = 2 * Math.PI * r;
  return `<svg class="e-donut" width="1456" height="816"><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#4a463f" stroke-width="70"/>
    <circle class="arc" cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${col}" stroke-width="70" transform="rotate(-90 ${cx} ${cy})"
      stroke-dasharray="${C}" stroke-dashoffset="${C}" data-to="${C * (1 - p / 100)}"/>
    <text x="${cx}" y="${cy + 18}" text-anchor="middle" font-size="58" font-weight="800" fill="${EC.CREAM}">${p}%</text>
    <text x="${cx}" y="${cy + r + 76}" text-anchor="middle" font-size="19" fill="#d6cfbf">${lab}</text></svg>`;
}
const TAG = (t) => `<div class="e-tagline">${t}</div>`;

/* ---------- 3-6. Scene11 ---------- */
async function endingScene11(el, run) {
  // 확인용: 면담 기록이 없으면 예시로 채워요
  if (!state.interviewed.length) {
    state.interviewed = [17, 3, 9, 5, 2, 7, 13, 10, 11, 20, 14, 18];
    state.interviewed.forEach((n, i) => {
      const opts = JUDGMENTS[n];
      state.judgments[n] = { ...opts[i % opts.length], order: i + 1 };
    });
  }
  const params = new URLSearchParams(location.search);
  let pairs = pickPairs();
  if (params.get("pairs")) {   // ?pairs=C,D
    const ids = params.get("pairs").split(",");
    const avoid = new Set();
    pairs = ids.map((id) => { const [l, r] = pickStudentsFor(id, avoid); avoid.add(l.number); avoid.add(r.number); return { id, left: l, right: r }; });
  }
  const shownA = pairs.some((p) => p.id === "A");

  await preload([...Array.from({ length: 20 }, (_, i) => `assets/chars/walk8/student${pad2(i + 1)}.webp`),
    "assets/cards/template.webp", ...state.interviewed.map((n) => `assets/cards/photo/${pad2(n)}.webp`)]);

  // 화면 뼈대: 전체 화면 층 + 그래프 층(왼쪽 글 패널 / 오른쪽 그래프)
  const root = html(`<div class="end">
      <div class="e-chart">
        <div class="e-vline"></div><div class="e-base"></div>
        <div class="e-panel"><div class="e-title"></div><div class="e-pane"></div></div>
        <div class="e-extra"></div><div class="e-labels"></div><div class="e-crowd"></div><div class="e-crowd24"></div>
      </div>
      <div class="e-full"></div>
    </div>`);
  el.appendChild(root);
  const chart = $(".e-chart", root), full = $(".e-full", root);
  const titleEl = $(".e-title", root), paneEl = $(".e-pane", root);
  const extra = $(".e-extra", root), labels = $(".e-labels", root), base = $(".e-base", root);
  const crowd = new Crowd($(".e-crowd", root), 100, 46, 11);
  const crowd24 = new Crowd($(".e-crowd24", root), 24, 66, 5);
  // 왼쪽 작은 증명사진에 마우스를 올리면: 그래프 속 그 학생이 통통 튀어요
  const hopFig = (num, on) => (crowd.track || []).forEach((t) => t.f.num === num && t.f.el.classList.toggle("hop", on));
  paneEl.addEventListener("mouseover", (e) => { const m = e.target.closest(".mini .idp"); if (m) hopFig(+m.closest(".mini").dataset.num, true); });
  paneEl.addEventListener("mouseout", (e) => { const m = e.target.closest(".mini .idp"); if (m) hopFig(+m.closest(".mini").dataset.num, false); });
  let live = true;
  const loop = (now) => { if (!live || !isCurrent(run)) return; crowd.render(now); crowd24.render(now); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);

  // 넘기기: 클릭·탭·스페이스·엔터(core) + 마우스 휠·스와이프. 한 번 넘긴 뒤 0.6초는 무시
  let lastNav = 0;
  const nav = () => { const t = performance.now(); if (t - lastNav < 600) return; lastNav = t; releaseClick(); };
  const onWheel = (e) => { if (e.deltaY > 8) nav(); };
  let ty = null;
  const onTs = (e) => (ty = e.touches[0].clientY);
  const onTe = (e) => { if (ty !== null && ty - e.changedTouches[0].clientY > 40) nav(); ty = null; };
  stage.addEventListener("wheel", onWheel, { passive: true });
  stage.addEventListener("touchstart", onTs, { passive: true });
  stage.addEventListener("touchend", onTe, { passive: true });
  const cleanup = () => {
    live = false;
    stage.removeEventListener("wheel", onWheel); stage.removeEventListener("touchstart", onTs); stage.removeEventListener("touchend", onTe);
  };
  const pending = [];   // 진행 중인 짧은 연출(사진 놓기 등)을 끝으로 보내는 함수들
  let drawUntil = 0;    // 막대·원형 그래프가 다 그려지는 시각
  async function next() {
    // 학생들이 걸어가며 그래프가 바뀌는 중에 클릭하면: 움직임만 끝내고 결과(마지막 모습)를 보여줘요.
    // 다음 장면으로는 한 번 더 클릭해야 넘어가요.
    const moving = () => crowd.busy || crowd24.busy || performance.now() < drawUntil;   // 막대·원형 그래프가 그려지는 중도 포함
    if (moving()) {
      const clicked = waitClick(1e9).then(() => "click");        // 움직이는 동안은 "클릭해서 계속" 안내를 띄우지 않아요
      const stopped = new Promise((r) => {
        const chk = () => (!moving() || !isCurrent(run) ? r("done") : setTimeout(chk, 100));
        chk();
      });
      if ((await Promise.race([clicked, stopped])) === "click") {
        crowd.finish(); crowd24.finish();
        drawUntil = 0; pending.splice(0).forEach((fn) => fn());   // 막대·원형 그래프도 바로 완성
        SFX.play("skip-click", { volume: 0.5 });
      } else {
        releaseClick();                                          // 기다리던 클릭은 정리 (아무 일도 안 일어나요)
      }
      if (!isCurrent(run)) { cleanup(); throw new Error("scene changed"); }
    }
    await waitClick(700);
    lastNav = performance.now();
    crowd.finish(); crowd24.finish();
    pending.splice(0).forEach((fn) => fn());
    SFX.play("page-next");
    if (!isCurrent(run)) { cleanup(); throw new Error("scene changed"); }
  }

  // 전체 화면 하나 띄우기 (그래프 층은 숨김)
  let curFull = null;
  async function showFull(inner, cls = "") {
    const scr = html(`<div class="e-screen ${cls}">${inner}</div>`);
    full.appendChild(scr);
    chart.classList.remove("on"); crowd.hideNow(); crowd24.hideNow(); extra.innerHTML = "";
    if (curFull) { const old = curFull; old.classList.remove("on"); setTimeout(() => old.remove(), 600); }
    curFull = scr;
    await wait(30); scr.classList.add("on");
    return scr;
  }
  function hideFull() {
    if (curFull) { const old = curFull; old.classList.remove("on"); setTimeout(() => old.remove(), 600); curFull = null; }
  }
  // 차례로 나타나기 (넘기면 바로 다 나타남)
  async function stagger(els, ms, sfx) {
    let cut = false;
    pending.push(() => { cut = true; els.forEach((e) => e.classList.add("on")); });
    for (const e of els) { if (cut) break; e.classList.add("on"); if (sfx) SFX.play(sfx); await wait(ms); }
  }

  // 그래프 화면 한 단계
  let lastStep = null;
  function chartStep(step, { title, note = "" }) {
    hideFull();
    chart.classList.add("on");
    if (titleEl.textContent !== title) { titleEl.innerHTML = title; titleEl.classList.remove("on"); requestAnimationFrame(() => titleEl.classList.add("on")); }
    const pane = html(`<div class="e-p">
        ${step.kicker ? `<div class="kick">${step.kicker}</div>` : ""}
        ${step.text ? `<div class="txt">${step.text}</div>` : ""}
        ${step.note || note ? `<div class="note">${step.note || note}</div>` : ""}
      </div>`);
    paneEl.querySelectorAll(".e-p").forEach((p) => { p.classList.remove("on"); setTimeout(() => p.remove(), 400); });
    paneEl.appendChild(pane);
    requestAnimationFrame(() => pane.classList.add("on"));
    SFX.play("text-in");
    // 오른쪽
    extra.querySelectorAll(".e-x").forEach((x) => { x.classList.remove("on"); setTimeout(() => x.remove(), 400); });
    const useCrowd24 = step.crowd && step.crowd.small;
    if (!step.crowd || useCrowd24) crowd.fadeOut();
    if (!useCrowd24) crowd24.fadeOut();
    base.style.opacity = step.sentence || step.donut || step.extraOnly ? 0 : 1;
    if (step.crowd) (useCrowd24 ? crowd24 : crowd).to(step.crowd, labels);
    let x = "";
    if (step.bars) x = barsHTML(step.bars, step.unit, step.scale);
    if (step.donut) x = donutHTML(...step.donut);
    if (step.sentence) x = `<div class="e-sentence">${step.sentence}</div>`;
    if (step.extra) x += step.extra;
    if (x) {
      const box = html(`<div class="e-x">${x}</div>`);
      extra.appendChild(box);
      const nb = box.querySelectorAll(".e-bar").length, na = box.querySelectorAll(".arc").length;
      if (nb) drawUntil = performance.now() + 250 + (nb - 1) * 250 + 900 + 50;
      if (na) drawUntil = performance.now() + 250 + 1300 + 50;
      requestAnimationFrame(() => {
        box.classList.add("on");
        const bars = box.querySelectorAll(".e-bar"), arcs = box.querySelectorAll(".arc");
        bars.forEach((b, i) => setTimeout(() => { if (b.classList.contains("now")) return; b.classList.add("grow"); SFX.play("bar-grow"); }, 250 + i * 250));
        arcs.forEach((a) => setTimeout(() => { if (a.style.transition === "none") return; a.style.strokeDashoffset = a.dataset.to; SFX.play("bar-grow"); }, 250));
        pending.push(() => {
          box.querySelectorAll(".e-bar").forEach((b) => b.classList.add("grow", "now"));
          box.querySelectorAll(".arc").forEach((a) => { a.style.transition = "none"; a.style.strokeDashoffset = a.dataset.to; });
        });
      });
    }
    lastStep = { step, title };
  }

  const metPhotos = (w) => state.interviewed.map((n) => idPhoto(n, w)).join("");
  // 그래프 화면 왼쪽 아래: 작은 증명사진 + 이름 옆 '실제로는' 꼬리표 + 작은 빨간 성적 그래프, 사진에 마우스를 올리면 면담 때 한 말
  const pairNote = (p) => [[p.left, 0], [p.right, 1]].map(([s, k]) => `<div class="mini" data-num="${s.number}">${idPhoto(s.number, 64, false)}
      <div class="mt"><div class="mn"><b>${s.name_ko}</b><span class="tc">${TRUTH[p.id][k]}</span></div>${miniGraph(s)}</div>
      <div class="tip">${QUOTES[p.id][s.number] ? `“${QUOTES[p.id][s.number]}”` : ""}</div></div>`).join("");

  try {
    await fadeFromBlack(800);

    /* ===== 화면 1. 당신의 평가 ===== */
    {
      const met = state.interviewed;
      const scr = await showFull(`<div class="yours-wrap"><h1 class="e-h">면담에서 당신은 이렇게 평가했습니다.</h1>
        <div class="yours">${met.map((n) => `<div class="yc anim${(state.judgments[n] && state.judgments[n].tag !== "F") ? " mono" : ""}">${idPhoto(n, 120)}<q>${state.judgments[n]?.text || ""}</q></div>`).join("")}</div></div>
        ${met.length > 10 ? `<div class="scroll-hint">아래로 스크롤하면 ${met.length - 10}명 더 ↓</div>` : ""}`, "yours-screen");
      const cells = [...scr.querySelectorAll(".yc")];
      await wait(500);
      await stagger(cells, 160, "photo-place");
      await next();
      // 평가가 한 명씩 적힘 → 사진이 흐려지고 → 도장 '쾅'
      cells.forEach((c) => {
        const j = state.judgments[+met[cells.indexOf(c)]];
        if (j) c.querySelector(".idp").insertAdjacentHTML("beforeend", `<span class="jst${j.tag === "F" ? " f" : ""}">${STAMP_LABEL[j.tag]}</span>`);
      });
      {
        let cut = false;
        pending.push(() => { cut = true; cells.forEach((c) => { c.querySelector("q").classList.add("on"); if (!c.classList.contains("judged")) c.classList.add("judged", "now"); }); });
        drawUntil = performance.now() + cells.length * 420 + 600;   // 도장 찍는 중 클릭하면 → 모두 바로 찍힌 모습 (한 번 더 클릭해야 넘어가요)
        (async () => {
          for (const c of cells) {
            if (cut || !isCurrent(run)) break;
            c.querySelector("q").classList.add("on"); c.classList.add("judged");
            SFX.play("text-in");
            if (c.querySelector(".jst")) setTimeout(() => { if (!c.classList.contains("now")) SFX.play("stamp", { volume: 0.7, gap: 120 }); }, 350);
            await wait(420);
          }
        })();
      }
      if (met.length > 10) {
        await next();
        scr.querySelector(".yours-wrap").style.transform = `translateY(-${Math.ceil((met.length - 10) / 5) * 298}px)`;
        scr.querySelector(".scroll-hint").style.opacity = 0; scr.classList.add("scrolled");
      }
      await next();
    }

    /* ===== 화면 2~5. 비교 쌍 두 개 ===== */
    for (const pair of pairs) {
      const P = PAIRS[pair.id], L = pair.left, R = pair.right;
      const side = (s, cls) => `<div class="ps ${cls}">${idPhoto(s.number, 190, false)}
          <p class="pn">${s.name_ko}</p><p class="pg">${gradesOf(s)}</p>
          <div class="pgraph">${gradeGraph(s.number, 430)}</div>
          <div class="pthink"><span>면담 때 당신의 생각</span>${state.judgments[s.number]?.text || ""}</div>
          <div class="pquote">“${QUOTES[pair.id][s.number] || ""}”</div></div>`;
      const scr = await showFull(`<h1 class="e-h big">${P.title}</h1>${side(L, "l")}${side(R, "r")}
        <div class="pask">${P.ask[0]}<small>${P.ask[1]}</small></div>`, "pair-screen");
      SFX.play("photo-place");
      await next();
      scr.classList.add("s-graph"); SFX.play("graph-drop");      // 성적 그래프가 위에서 떨어짐
      await next();
      scr.classList.add("s-think"); SFX.play("text-in");        // 그래프 → 작은 성적 글자 + 당신의 생각
      await next();
      scr.classList.add("s-quote"); SFX.play("text-in");        // 그런데, (생각은 흐려지고 학생의 말)
      setTimeout(() => {                                         // 질문 한 줄: 마지막 대사 아래 ~ 화면 맨 아래 사이의 가운데
        const ask = scr.querySelector(".pask");
        const low = Math.max(...[...scr.querySelectorAll(".pquote")].map((q) => q.offsetTop + q.offsetHeight + q.offsetParent.offsetTop));
        ask.style.top = Math.round((low + 816) / 2 - ask.offsetHeight / 2 - 14) + "px";   // 가운데보다 살짝 위
      }, 520);
      await next();
      for (const step of P.data(L, R)) {
        chartStep(step, { title: P.title, note: pairNote(pair) });
        await next();
      }
      await showFull(`<div class="e-big">${P.end}</div>`);
      await next();
    }

    /* ===== 화면 6. 이 차이는 학생들만의 이야기가 아닙니다 ===== */
    {
      const T = "이 차이는 학생들만의 이야기가 아닙니다";
      // D-1: 마지막 100명 그래프를 그대로 세우고, 이름표만 바뀜
      const prev = pairs.flatMap((p) => PAIRS[p.id].data(p.left, p.right)).filter((s) => s.crowd).pop();
      chartStep({ crowd: { ...prev.crowd, track: null, keep: false },
        kicker: `<s>${prev.kicker}</s><br>→ 일하는 사람 100명이라면` }, { title: T });
      crowd.finish();
      await next();
      chartStep({ crowd: { groups: [[52, EC.SKY, "일에 AI를 씀"], [48, EC.SAND_M, "그 외"]], cols: 10 },
        kicker: "일하는 사람 100명이라면", text: "1년 전에는 52명이 일에 AI를 썼습니다." }, { title: T });
      await next();
      const H = 46, rg = H * 0.125, y52 = BASE - 5.2 * (H + rg);
      const b0 = crowdLayout([[67, "", ""], [33, "", ""]], H, 10).slots.filter((s) => s.g === 0);
      const bl = Math.min(...b0.map((s) => s.x)) - H * 0.3 - 10, br = Math.max(...b0.map((s) => s.x)) + H * 0.3 + 10;
      chartStep({ crowd: { groups: [[67, EC.SKY, "일에 AI를 씀"], [33, EC.SAND_M, "그 외"]], cols: 10, keep: true },
        kicker: "일하는 사람 100명이라면", text: `1년 전에는 52명, 지금은 ${em("67명", EC.SKY)}이 일에 AI를 씁니다.`,
        extra: `<div class="e-dash" style="left:${bl}px;width:${br - bl}px;top:${y52}px"></div>
                <div class="e-dashlab" style="left:${br + 8}px;top:${y52 - 14}px">← 1년 전 52명</div>` }, { title: T });
      await next();
    }

    /* ===== AI는 시간을 벌어 준다. 모두에게 똑같이는 아니다 ===== */
    {
      const T = "AI는 시간을 벌어 준다. 모두에게 똑같이는 아니다";
      chartStep({ bars: [[2.9, EC.SAND_M, "한 달에 한 번 쓰는 사람"], [5.9, EC.SKY, "매주 쓰는 사람"]], unit: "시간", scale: 55,
        kicker: "AI를 쓰는 사람이 일주일에 아낀 시간",
        text: `AI를 매주 쓰는 사람은 일주일에 ${em("5.9시간", EC.SKY)}을 아꼈습니다. 한 달에 한 번 쓰는 사람의 두 배입니다.` }, { title: T });
      await next();
      if (!shownA) {   // 쌍 A가 안 나왔을 때만
        chartStep({ bars: [[8.3, EC.STEEL, "무료로 쓰는 사람"], [11.4, EC.ORANGE, "돈을 내고 쓰는 사람"]], unit: "%", scale: 30,
          kicker: "일하는 사람이 AI로 아낀 업무시간",
          text: `무료 AI를 쓰는 사람은 업무시간을 8.3% 아꼈고, ${em("돈을 내고 쓰는 사람", EC.ORANGE)}은 11.4%를 아꼈습니다.` }, { title: T });
        await next();
      }
    }

    /* ===== 아낀 시간은 어디로 갔을까 ===== */
    {
      const T = "아낀 시간은 어디로 갔을까";
      chartStep({ bars: [[1.5, EC.SAND_M, "1년 전"], [3.7, EC.SKY, "지금"]], unit: "시간", scale: 75,
        kicker: "일하는 사람이 AI로 아낀 시간 (일주일)",
        text: `AI 덕분에 일하는 사람이 아낀 시간은 1년 사이 일주일에 1.5시간에서 ${em("3.7시간", EC.SKY)}으로 늘었습니다.` }, { title: T });
      await next();
      chartStep({ donut: [63.1, EC.RED, "아낀 시간 중 다시 일에 쓰인 몫"],
        kicker: "일하는 사람이 AI로 아낀 시간", text: `AI로 아낀 시간의 ${em("63.1%", EC.RED)}는 다시 일에 쓰였습니다.` }, { title: T });
      await next();
      chartStep({ crowd: { groups: [[88, EC.RED, "번아웃을 겪음"], [12, EC.STEEL_M, "그 외"]], cols: 10 },
        kicker: "AI로 생산성이 가장 많이 오른 사람 100명이라면", text: `${em("88명", EC.RED)}은 번아웃을 겪고 있었습니다.`,
        note: "AI 도구를 들인 회사에서, 직원들은 더 빨리 일했고, 더 많은 일을 맡았고, 아무도 시키지 않았는데 더 오래 일했습니다." }, { title: T });
      await next();
    }

    /* ===== 다리 ①②③ → 시간빈곤이란 ===== */
    await showFull(`<div class="e-big">아낀 시간이 다시 일로 돌아간다면,<br>하루 중 내가 고를 수 있는 시간은 늘지 않습니다.</div>`);
    await next();
    {
      const scr = await showFull(`<div class="e-photos">${metPhotos(state.interviewed.length > 10 ? 58 : 74)}</div>
        <div class="e-big lower anim">면담에서 만난 학생들도 그랬습니다.<br>과제 하나에 걸리는 시간이 저마다 달랐고, 남는 시간도 저마다 달랐습니다.</div>`);
      await stagger([...scr.querySelectorAll(".idp")], 90, "photo-place");
      scr.querySelector(".e-big").classList.add("on");
      await next();
    }
    {
      const scr = await showFull(`<div class="e-big q1">시간이 없다는 건 바쁘다는 뜻만이 아닙니다.<br>내 시간을 고를 자유가 없다는 뜻입니다.</div>
        <div class="e-big q2 anim">왜 내 시간은 사라져버린 걸까요?</div>`);
      await next();
      scr.classList.add("ask"); SFX.play("text-in");
      await next();
    }
    {
      // 하루 24시간 막대: 세 칸으로 나뉨 → 분리선이 이리저리 → 수면이 7시간 아래로, 재량이 확 줄어든 뒤 → 시간빈곤 정의
      // 칸 4개 = 수면 · 씻고 먹기(둘이 합쳐 필수시간) · 의무 · 재량, 합은 항상 24시간 (모양은 style.css의 .e-d24)
      const D = {
        normal: [7.5, 3, 8, 5.5],
        wander: [[8, 3, 7, 6], [7, 3.5, 9, 4.5], [7.5, 2.5, 8.5, 5.5], [8, 3, 7.5, 5.5], [7.5, 3, 8, 5.5]],
        poor: [5.5, 2.5, 13.5, 2.5],
      };
      const SEG = [["sleep", "수면"], ["care", "씻고 먹기"], ["duty", "의무"], ["free", "재량"]];
      const scr = await showFull(`<h1 class="e-h">시간빈곤이란</h1>
        <div class="e-d24 anim blank">
          <div class="grp"><span class="need">필수시간</span><span class="duty">의무시간</span><span class="free">재량시간</span></div>
          <div class="bar">${SEG.map(([k, n]) => `<div class="sg ${k}"><b>${n}</b><i></i></div>`).join("")}</div>
          <div class="seven" style="left:${(7 / 24) * 100}%"><span>수면 7시간</span></div>
          <div class="ticks">${[0, 6, 12, 18, 24].map((h) => `<span style="left:${(h / 24) * 100}%">${h}시</span>`).join("")}</div>
        </div>
        <div class="e-mid anim">하루 24시간은 세 가지로 나뉩니다.<br>자고 씻고 먹는 <b>필수시간</b>. 일·집안일·통근 같은 <b>의무시간</b>. 그리고 내가 고를 수 있는 <b>재량시간</b>.</div>
        <div class="e-mid m2 anim">재량시간이 보통 사람의 60%에도 못 미치거나, 하루 7시간도 자지 못한다면.<br>우리는 그것을 <b class="hl">시간빈곤</b>이라고 부릅니다.</div>`);
      const box = scr.querySelector(".e-d24"), segs = [...box.querySelectorAll(".sg")], grp = box.querySelectorAll(".grp span");
      let cur;
      const set = (v) => {
        cur = v;
        const pct = (h) => (h / 24) * 100 + "%";
        segs.forEach((g, k) => { g.style.width = pct(v[k]); g.querySelector("i").textContent = Math.round(v[k] * 2) / 2 + "시간"; });
        [[0, v[0] + v[1]], [v[0] + v[1], v[2]], [v[0] + v[1] + v[2], v[3]]].forEach(([a, w], k) => { grp[k].style.left = pct(a); grp[k].style.width = pct(w); });
      };
      let skip = false, wake = null;                      // 연출 중에 클릭하면 (쉬는 중이어도) 바로 마지막 모습으로
      const skipper = () => { skip = true; if (wake) wake(); };
      const pause = (ms) => (skip ? Promise.resolve() : new Promise((r) => { const t = setTimeout(r, ms); wake = () => { clearTimeout(t); r(); }; }));
      const F = 1.5;                                      // 움직임 빠르기 (1.5배)
      stage.addEventListener("click", skipper);
      const tween = (to, ms) => new Promise((done) => {
        const from = cur, t0 = performance.now();
        const f = (t) => {
          const u = skip ? 1 : Math.min(1, (t - t0) / ms), e = u * u * (3 - 2 * u);
          set(from.map((a, k) => a + (to[k] - a) * e));
          u < 1 ? requestAnimationFrame(f) : done();
        };
        requestAnimationFrame(f);
      });
      set(D.normal);
      box.classList.add("on"); SFX.play("text-in");                       // 회색 24시간 막대
      await pause(800 / F);
      box.classList.remove("blank");                                       // 세 가지 시간으로 색이 나뉨
      scr.querySelector(".e-mid").classList.add("on"); SFX.play("text-in");
      await pause(2400 / F);
      for (const v of D.wander) { if (skip) break; await tween(v, 750 / F); }  // 분리선이 이리저리
      await pause(300 / F);
      await tween(D.poor, 1400 / F);                                           // 의무가 확 늘고, 수면·재량이 확 줄어듦
      box.classList.add("poor"); SFX.play("bar-grow");
      await pause(1000 / F);
      stage.removeEventListener("click", skipper);
      scr.querySelector(".m2").classList.add("on"); SFX.play("text-in");  // 시간빈곤 정의
      await next();
    }

    /* ===== 우리는 이미 덜 자고 있다 (시간빈곤의 기준 · 잠) ===== */
    {
      const T = "우리는 이미 덜 자고 있다";
      await showFull(`<h1 class="e-h">${T}</h1><div class="e-chip">시간빈곤의 기준 · 잠</div>
        <div class="e-mid big">2024년, 한국인의 평균 수면시간이 1999년 조사를 시작한 뒤 처음으로 줄었습니다.</div>`);
      await next();
      const sleep = { crowd: { groups: [[75, EC.BLUE, "7시간을 못 잠"], [25, EC.SAND_M, "그 외"]], cols: 10 },
        kicker: "대학생 100명이라면", text: `${em("75명", EC.BLUE)}은 시험기간에 7시간을 못 잤습니다.`, extra: TAG("시간빈곤의 기준 · 잠") };
      chartStep(sleep, { title: T });
      await next();
      const q = html(`<div class="e-p-q">당신은 어젯밤 몇 시간 잤나요?</div>`);
      $(".e-p:last-child", paneEl).appendChild(q);
      requestAnimationFrame(() => q.classList.add("on")); SFX.play("text-in");
      await next();
    }

    /* ===== 가장 바쁜 사람은 배울 시간조차 없다 (시간빈곤의 기준 · 재량시간) ===== */
    chartStep({ crowd: { groups: [[11, EC.RED, "시간을 낼 수 없다고 답함"], [13, EC.STEEL_M, "그 외"]], cols: 4, small: true },
      kicker: "AI를 1년 넘게 쓰고 교육도 세 번 이상 받은 사람들에게 물었습니다.",
      text: `24명 중 ${em("11명", EC.RED)}은 밀린 업무 때문에 AI를 공부할 시간을 낼 수 없다고 답했습니다.`,
      note: `<b class="quote">“AI를 공부하고 할 이럴 시간이 없어요.”</b>`, extra: TAG("시간빈곤의 기준 · 재량시간") },
      { title: "가장 바쁜 사람은 배울 시간조차 없다" });
    await next();

    /* ===== 닫힌 순환 ===== */
    {
      const scr = await showFull(`<h1 class="e-h">닫힌 순환</h1>
        <svg class="e-cycle" width="1456" height="816"><defs><marker id="ecA" markerWidth="12" markerHeight="12" refX="6" refY="6" orient="auto"><path d="M0,0 L12,6 L0,12 z" fill="${EC.RED}"/></marker></defs>
          <circle class="ring" cx="728" cy="370" r="165" fill="none" stroke="${EC.RED}" stroke-width="4" pathLength="1" stroke-dasharray="0.93 1" stroke-dashoffset="0.93" marker-end="url(#ecA)" transform="rotate(-80 728 370)"/></svg>
        <div class="cy anim" style="left:528px;top:150px;width:400px;text-align:center">시간이 없습니다</div>
        <div class="cy anim" style="left:912px;top:350px;width:300px">배울 수 없습니다</div>
        <div class="cy anim" style="left:478px;top:552px;width:500px;text-align:center">하던 방식대로 계속 일합니다</div>
        <div class="cy anim" style="left:214px;top:350px;width:330px;text-align:right">시간은 더 없어집니다</div>
        <div class="e-mid cyc anim">이 악순환은 개인의 의지 부족 때문이 아닙니다.<br>시간빈곤은 환경과 제도가 만든 구조에 의해 탄생했습니다.</div>`);
      await wait(300);
      scr.querySelector(".ring").classList.add("draw");
      await stagger([...scr.querySelectorAll(".cy")], 700, "text-in");
      await next();
      scr.querySelector(".cyc").classList.add("on"); SFX.play("text-in");
      await next();
    }

    /* ===== 나레이션 → Scene12 ===== */
    {
      const scr = await showFull(`<div class="e-final">
          <p class="anim">당신은 게으르지 않았습니다. 밤을 새워 일했습니다.</p>
          <p class="anim">다만 배울 시간이 없었을 뿐입니다. 면담에서 당신이 평가했던 학생들처럼.</p>
          <p class="anim strong">시간빈곤은 혼자 더 노력해서 벗어날 수 있는 문제가 아닙니다.</p></div>`, "dark");
      await wait(700);
      await stagger([...scr.querySelectorAll("p")], 2400, "text-in");
      await next();
    }
    cleanup();
    await fadeToBlack(1500);
    goToScene(12);
  } catch (e) {
    cleanup();
    if (e.message !== "scene changed") console.error(e);
  }
}

if (ENDING_READY) SCENES[11] = endingScene11;
