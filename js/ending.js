/* =========================================================
   ending.js — 엔딩 리뉴얼 (Claude 담당 파일)
   ---------------------------------------------------------
   1) 면담 직후 "학생 평가 고르기"  → askJudgment()  ← Scene3에서 불러요 (완성)
   2) 고른 평가로 엔딩 비교 쌍 2개 고르기 → pickPairs()   (완성)
   3) 새 Scene11 (당신의 평가 → 비교 쌍 → 100명 그래프 → 시간빈곤) (작업 중)
      ENDING_READY가 true가 되기 전까지는 예전 Scene11이 그대로 나와요.
   ※ 이 파일은 엔딩 담당만 고쳐요. 다른 작업은 이 파일을 건드리지 마세요.
   ========================================================= */
const ENDING_READY = false;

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

/* ---------- 3. 새 Scene11 (작업 중) ---------- */
if (ENDING_READY && typeof endingScene11 === "function") SCENES[11] = endingScene11;
