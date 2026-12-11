/* =========================================================
   scenes.js — 장면 1~12
   장면마다 함수 하나예요. goToScene(번호)로 이동해요.
   (el = 그 장면의 <section>, run = 장면 번호표. 장면이 바뀌면 오래된 동작은 멈춰요)
   ========================================================= */

const A = "assets/";

/* =========================================================
   Scene0 타이틀 — 교실 → 줌 트랜지션(교실이 흐려지며 물러나고, 학교 풍경이 겹쳐 들어오며 물러남) → 학교·거리 → 하늘로 쭉 (패럴랙스) → 흰빛 하늘에 제목 + START
   배경은 레이어 그림(assets/intro/)을 샘플 풀샷(가로 748 × 세로 2000) 위치 그대로 쌓아요. 화면에서는 K배로 키워요
   ========================================================= */
const INTRO_KIDS = [   // [그림, 왼쪽, 위, 너비, 움직임, 발끝 높이] — 빈 교실 그림(1456×816) 기준. 표 순서 = 겹치는 순서
  ["6", 1292, 60, 101, "type", 247], ["11", 1350, 97, 93, "type", 285], ["3b", 576, 29, 137, "wave", 310], ["1", 502, 77, 129, "breathe", 311],
  ["5", 1041, 27, 218, "chat", 319], ["2", 151, 28, 284, "laugh", 320], ["4", 124, 103, 111, "breathe", 343], ["7", 700, 142, 127, "run", 396],
  ["9", 834, 219, 125, "run", 459], ["10", 615, 247, 103, "run left", 476], ["8", 1060, 349, 151, "point", 615], ["14", 279, 323, 130, "nod", 622],
  ["3a", 37, 366, 265, "breathe", 650], ["13", 338, 473, 144, "groove", 761], ["12", 77, 457, 134, "breathe", 768],
];
// 배경 레이어 [그림, 왼쪽, 위, 너비, 높이(샘플 기준), 패럴랙스(1 = 카메라와 같이, 작을수록 천천히 = 멀리), 작은 움직임, 구름이 들어오는 쪽(-1 왼쪽, 1 오른쪽)]
// 표 순서 = 뒤 → 앞
const INTRO_LAYERS = [
  ["sky", -6, 0, 761, 2000, 0.55, ""],
  ["tree_b1", 666, 1823, 80, 135, 0.96, "sway"], ["tree_b2", 229, 1890, 60, 79, 0.96, "sway"],
  ["cloud_blue", 36, 1248, 325, 190, 0.7, "drift", -1], ["cloud_small", 0, 1000, 173, 159, 0.74, "drift", -1], ["cloud_big", 451, 766, 297, 314, 0.8, "drift", 1],
  ["road", 0, 1780, 748, 220, 1, ""],
  ["school", 273, 1632, 225, 351, 1, ""], ["windows", 305, 1708, 136, 220, 1, ""],
  ["tree1", 104, 1797, 155, 140, 1, "sway"], ["tree2", 563, 1759, 154, 216, 1, "sway"], ["tree3", 219, 1887, 77, 87, 1, "sway"],
  ["tree4", 456, 1888, 63, 87, 1, "sway"], ["tree5", 56, 1855, 60, 117, 1, "sway"], ["tree6", 658, 1818, 90, 157, 1, "sway"],
  ["tree7", 199, 1803, 58, 170, 1, "sway"],
];
const INTRO = {
  K: 1456 / 748,                         // 샘플 → 화면 배율
  FOCUS: [373, 1778],                    // 줌 트랜지션이 모이는 곳(샘플 좌표) = 학교 가운데 줄 위에서 두 번째 창문
  HOLD: 3.0,                             // 교실을 보여 주는 시간(초)
  ZOOM: 1.8,                             // 줌 트랜지션 시간(초)
  IN: 2.2,                               // 학교 풍경이 들어올 때 처음 배율(클수록 더 많이 물러나요)
  OUT: 0.42,                             // 교실이 물러나며 작아지는 배율
  BLUR: 12,                              // 트랜지션 중간의 가장 큰 흐림(px)
  PAUSE: 0.7,                            // 학교·거리를 보여 주는 시간(초)
  PAN: 3.4,                              // 하늘로 올라가는 시간(초)
};
const ioEase = (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2);       // 천천히 출발 → 천천히 멈춤
const smooth01 = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
const clamp01 = (v) => Math.max(0, Math.min(1, v));
async function scene0(el, run) {
  const I = INTRO, K = I.K, WH = 2000 * K, YS = WH - 816;      // 세상 높이, 학교·거리를 보여 주는 카메라 위치
  const fx = I.FOCUS[0] * K, fy = I.FOCUS[1] * K, F = [fx, fy - YS];   // 초점(세상 좌표)과, 학교 화면에서 그 초점이 놓이는 자리

  await preload([...INTRO_LAYERS.map(([n]) => A + `intro/${n}.webp`),
                 A + "intro/classroom.webp", ...INTRO_KIDS.map(([n]) => A + `intro/st${n}.webp`)]);
  el.style.background = "#b9d3cf";     // 트랜지션 중 교실 가장자리 뒤로 보이는 색(교실 벽과 비슷하게)
  const room = html(`<div class="intro-room"><img class="ir-bg" src="${A}intro/classroom.webp" alt=""></div>`);
  const col = html(`<div class="intro-col" style="height:${WH}px"></div>`);
  const layers = [];
  INTRO_LAYERS.forEach((l, i) => {
    const [n, x, y, w, h, f, anim, dir = 0] = l;
    const d = html(`<div class="il ${anim ? "il-" + anim : ""}" style="left:${x * K}px;top:${y * K}px;width:${w * K}px;height:${h * K}px">
        <img src="${A}intro/${n}.webp" alt="" style="animation-delay:${(-(i * 1.3) % 7).toFixed(1)}s;${anim === "sway" ? `animation-duration:${(4.2 + (i % 4) * 0.7).toFixed(1)}s` : ""}"></div>`);
    col.append(d); layers.push([d, f, dir, y * K, h * K]);
  });
  const world = html(`<div class="intro-world"></div>`);
  world.append(col);
  const kids = INTRO_KIDS.map(([n, x, y, w, move, foot], i) => {
    const k = html(`<div class="ir-kid ${move.includes("left") ? "dash-l" : move === "run" ? "dash" : ""}" style="left:${x}px;top:${y}px;width:${w}px;z-index:${i + 1}">
        <img class="ic-${move.split(" ")[0]}" src="${A}intro/st${n}.webp" alt="" style="animation-delay:${(-(i * 0.37) % 1.9).toFixed(2)}s"></div>`);
    room.append(k);
    return [k, Math.min(1, Math.max(0, (foot - 240) / 530))];     // 깊이: 0 = 뒤쪽, 1 = 앞쪽
  });
  // 학생 패럴랙스: 마우스를 따라 앞줄 학생일수록 많이 움직여요
  let mx = 0, my = 0;
  const layerKids = () => kids.forEach(([k, d]) => (k.style.transform = `translate(${(-mx * 14 * d).toFixed(1)}px, ${(-my * 6 * d).toFixed(1)}px)`));
  el.onmousemove = (e) => { const r = el.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width - 0.5; my = (e.clientY - r.top) / r.height - 0.5; layerKids(); };
  const fade = html(`<div class="intro-fade"></div>`);           // 위로 갈수록 흰빛이 도는 하늘(제목 자리)
  const chars = (s) => [...s].map((c) => (c === " " ? " " : `<span>${c}</span>`)).join("");
  const title = html(`<div class="intro-title">
      <h1><span class="ln">${chars("당신의 하루는")}</span><span class="ln">${chars("24시간이 아니다.")}</span></h1>
      <i class="intro-rule"></i>
      <button class="intro-start clickable" type="button">START</button></div>`);
  title.querySelectorAll("h1 span span").forEach((s, i) => (s.style.transitionDelay = `${0.15 + i * 0.07}s`));
  el.append(room, world, fade, title);

  // 풍경 카메라: 배율 s와, 화면 왼쪽 위가 보는 세상 위치(X, Y). 하늘로 올라갈 때는 레이어마다 다른 속도(패럴랙스)
  const cam = (s, X, Y) => {
    col.style.transform = `scale(${s}) translate(${-X}px, ${-Y}px)`;
    const up = Math.max(0, YS - Y);                                                  // 학교 화면에서 위로 올라간 거리
    layers.forEach(([d, f, dir, ly, lh]) => {
      let tx = 0;
      if (dir) {                                                                     // 구름: 화면 위에서 내려오며 옆에서 가운데 쪽으로 미끄러져 들어와요
        const top = (ly - up * (1 - f) - Y) * s;
        tx = dir * 420 * (1 - smooth01((top + lh) / (lh + 816 * 0.6)));
      }
      d.style.transform = f === 1 && !tx ? "" : `translate(${tx.toFixed(1)}px, ${(-up * (1 - f)).toFixed(1)}px)`;
    });
    fade.style.opacity = clamp01(1 - Y / 1500).toFixed(3);                           // 하늘 위쪽에 가까워질수록 흰빛
  };
  // 줌 트랜지션(u: 0 → 1): 교실은 흐려지며 초점 쪽으로 작아지고, 풍경은 초점을 중심으로 크게 겹쳐 들어와 제자리로 물러나요
  const transition = (u) => {
    const e = ioEase(u);
    const rs = 1 + (I.OUT - 1) * e, rcx = 728 + (F[0] - 728) * e, rcy = 408 + (F[1] - 408) * e;
    room.style.transform = `translate(${(rcx - 728 * rs).toFixed(1)}px, ${(rcy - 408 * rs).toFixed(1)}px) scale(${rs.toFixed(4)})`;
    room.style.filter = `blur(${(I.BLUR * smooth01(u / 0.55)).toFixed(1)}px)`;
    const s = Math.pow(I.IN, 1 - e);                                                 // 풍경 배율: 일정한 비율로 줄어요
    cam(s, fx - F[0] / s, fy - F[1] / s);
    world.style.opacity = smooth01((u - 0.02) / 0.55).toFixed(3);
    const wb = I.BLUR * (1 - smooth01((u - 0.3) / 0.6));
    world.style.filter = wb > 0.1 ? `blur(${wb.toFixed(1)}px)` : "";
  };
  const END = I.HOLD + I.ZOOM + I.PAUSE + I.PAN;

  // ① 교실이 밝아지며 나타나고 → 줌 트랜지션 → 학교·거리 → 하늘
  transition(0);
  fader.style.transition = "none"; fader.style.opacity = 1;
  await wait(30);
  // 교실 웅성웅성: 교실이 보이는 동안 서서히 커졌다가, 줌으로 멀어지면 작아져 사라져요
  const chat = SFX.muted || !SOUNDS["classroom-chatter"] ? null : new Audio(SOUNDS["classroom-chatter"]);
  const CHAT_VOL = SFX.volume * 0.7;
  const chatOff = () => { if (chat) { chat.pause(); chat.src = ""; } };
  if (chat) {
    chat.volume = 0;
    // 브라우저는 방문자가 한 번도 클릭하지 않은 페이지에서 소리를 막아요.
    // 막히면 검은 화면에 "클릭하면 시작해요"를 띄우고, 클릭하는 순간 소리와 함께 시작해요.
    const allowed = await Promise.race([chat.play().then(() => true, () => false), wait(600).then(() => false)]);
    if (!allowed) {
      chat.pause();
      const gate = html(`<button class="intro-gate" type="button">클릭하면 시작해요<small>소리가 함께 나와요</small></button>`);
      document.getElementById("stage").appendChild(gate);
      requestAnimationFrame(() => gate.classList.add("on"));
      await new Promise((r) => (gate.onclick = (e) => { e.stopPropagation(); chat.play().catch(() => {}); r(); }));
      gate.classList.remove("on");
      setTimeout(() => gate.remove(), 500);
      if (!isCurrent(run)) { chatOff(); return; }
    }
  }
  fadeFromBlack(900);
  await new Promise((done) => {
    const t0 = performance.now();
    let w1 = false, w2 = false, roomOff = false;
    const f = (now) => {
      if (!isCurrent(run)) { chatOff(); return done(); }
      const t = (now - t0) / 1000;
      if (chat && !chat.paused) {
        const inV = clamp01(t / 0.9), outV = 1 - clamp01((t - I.HOLD) / (I.ZOOM * 0.7));
        chat.volume = Math.min(1, CHAT_VOL * inV * outV * outV);
        if (outV <= 0) chatOff();
      }
      if (!w1 && t > I.HOLD) { w1 = true; SFX.play("intro-whoosh", { volume: 0.6 }); }                    // 줌 트랜지션
      if (!w2 && t > I.HOLD + I.ZOOM + I.PAUSE) { w2 = true; SFX.play("intro-whoosh", { volume: 0.45 }); }  // 하늘로
      if (t < I.HOLD + I.ZOOM) transition(clamp01((t - I.HOLD) / I.ZOOM));
      else {
        if (!roomOff) { roomOff = true; transition(1); room.style.display = "none"; el.onmousemove = null; }   // 교실은 이제 안 보여서 숨겨요
        const t2 = t - I.HOLD - I.ZOOM - I.PAUSE;
        cam(1, 0, t2 < 0 ? YS : YS * (1 - ioEase(Math.min(1, t2 / I.PAN))));
      }
      t < END ? requestAnimationFrame(f) : done();
    };
    requestAnimationFrame(f);
  });
  if (!isCurrent(run)) return;

  // ② 제목(한 글자씩 또렷해짐) → START
  await wait(250);
  title.classList.add("on");
  SFX.play("title-brush");
  await wait(2000);
  const btn = $(".intro-start", title);
  btn.classList.add("on");
  await new Promise((r) => (btn.onclick = (e) => { e.stopPropagation(); r(); }));
  SFX.play("start-click");
  if (!isCurrent(run)) return;
  btn.disabled = true;
  await fadeToBlack(900);
  goToScene(1);                         // Scene1은 검은 화면에서 시작해요
  fader.style.transition = "none"; fader.style.opacity = 0;
}

/* =========================================================
   Scene1 도입부
   ========================================================= */
async function scene1(el, run) {
  el.style.background = "#000";
  const line = html(`<p class="s1-text">학기가 끝났어. 상담을 시작해야해!</p>`);
  const img = html(`<img class="full" src="${A}text/s1_who.webp" alt="누구를 먼저 면담할까?" style="opacity:0">`);
  el.append(line, img);
  preload([A + "cards/template.webp"]);

  // 검은 화면 글귀: 예전보다 1.5배 빠르게 (모든 시간 ÷ 1.5)
  await wait(530);
  SFX.play("text-in"); await show(line, 1000); await wait(1200); await hide(line, 1000);
  await wait(400);
  SFX.play("text-in"); await show(img, 1000); await wait(1200); await hide(img, 1000);
  await wait(270);
  if (isCurrent(run)) goToScene(2);
}

/* =========================================================
   Scene2 학생 선택 (성적 카드)
   ========================================================= */
const S2 = {
  built: false,
  scrollEl: document.getElementById("s2-scroll"),
  gridEl: document.getElementById("s2-grid"),
  savedScroll: 0,
  running: false,
};
// 도장 그림 한 장(stamps.webp)에서 몇 번째 칸인지
const STAMP_ORDER = ["A", "A-", "B+", "B", "B-", "C+", "C"];
const slotOf = (n) => S2.gridEl.querySelector(`.card-slot[data-number="${n}"]`);

function buildCards() {
  CARDS_DATA.students.forEach((s) => {
    const id = pad2(s.number);
    // 슬롯머신 릴: 다른 학생 카드 12장 + 맨 끝에 이 학생
    const others = CARDS_DATA.students.map((x) => x.number).filter((n) => n !== s.number).sort(() => Math.random() - 0.5);
    const reel = others.slice(0, 6).concat([s.number])
      .map((n) => `<img src="${A}cards/photo/${pad2(n)}.webp" alt="">`).join("");
    // 빨간 선이 그려지는 길 (시작점 + 성적 4점)
    const d = s.path_points.map((p, i) => (i ? "L" : "M") + p.x + " " + p.y).join(" ");
    const L = s.path_length_px;
    const stamps = s.stages.map((g) =>
      `<div class="stamp" title="${g.grade}" style="left:${g.stamp_center.x - 52}px;top:${g.stamp_center.y - 52}px;background-position:${-STAMP_ORDER.indexOf(g.grade) * 104}px 0"></div>`).join("");

    const slot = html(`
      <div class="card-slot" data-number="${s.number}">
        <div class="card-flip">
          <div class="face front"><div class="card-inner">
            <img class="base" src="${A}cards/template.webp" alt="">
            <div class="reel-window" style="visibility:hidden"><div class="reel-strip">${reel}</div></div>
            <svg width="1200" height="560" viewBox="0 0 1200 560">
              <defs><mask id="mask${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="1200" height="560">
                <path class="draw-path" d="${d}" fill="none" stroke="#fff" stroke-width="44" stroke-linejoin="round"
                  stroke-dasharray="${L} ${L + 10}" stroke-dashoffset="${L}" style="transition:stroke-dashoffset .5s ease-in-out"/>
              </mask></defs>
              <image href="${A}cards/line/${id}.webp" width="1200" height="560" mask="url(#mask${id})"/>
            </svg>
            ${stamps}
            <div class="card-name">${s.name_ko} · ${s.name_en}</div>
            <div class="front-done">면담 완료</div>
          </div></div>
          <div class="face back"><div class="card-inner">
            <img class="back-paper" src="${A}cards/template.webp" alt="">
            <div class="back-name">${s.name_ko}<br>${s.name_en}</div>
            <div class="back-stamp">면담 완료</div>
          </div></div>
        </div>
        <div class="ask-bubble">이 학생을 면담할까?</div>
      </div>`);
    slot.addEventListener("click", () => onCardClick(slot, s));
    S2.gridEl.appendChild(slot);
  });

  // 학생 20명 카드 모두 동시에 슬롯머신 → 선 긋기 → 도장 (스크롤하지 않아도 아래 카드까지 함께 진행돼요)
  S2.gridEl.querySelectorAll(".card-slot").forEach((c) => revealCard(c));
  S2.built = true;
}

async function revealCard(slot) {
  const s = student(+slot.dataset.number);
  const win = slot.querySelector(".reel-window");
  const strip = slot.querySelector(".reel-strip");
  const path = slot.querySelector(".draw-path");
  const stamps = slot.querySelectorAll(".stamp");
  // ① 슬롯머신
  win.style.visibility = "visible";
  await wait(30);
  strip.classList.add("spinning");
  SFX.play("slot-spin", { volume: 0.5, gap: 300 });
  strip.style.transform = `translateY(${-(strip.children.length - 1) * 560}px)`;
  await wait(1900);
  strip.classList.remove("spinning");
  strip.style.transform = "none";
  strip.replaceChildren(strip.lastElementChild);
  // ② 성적 4단계: 선이 그 점까지 → 도장 '쾅'
  for (let i = 0; i < s.stages.length; i++) {
    path.style.strokeDashoffset = L_minus(s, i);
    SFX.play("line-draw", { volume: 0.6, gap: 150 });
    await wait(520);
    stamps[i].classList.add("hit");
    SFX.play("stamp", { volume: 0.7, gap: 120 });
    slot.classList.remove("thud"); void slot.offsetWidth; slot.classList.add("thud");
    await wait(330);
  }
  // ③ 이름
  slot.querySelector(".card-name").classList.add("show");
  await wait(300);
  slot.classList.add("ready");
}
const L_minus = (s, i) => s.path_length_px - s.stages[i].draw_until_px;

async function onCardClick(slot, s) {
  if (!slot.classList.contains("ready") || slot.classList.contains("done")) return;
  if (S2.busy || document.getElementById("modal").classList.contains("show")) return;
  clearKnock();
  SFX.play("card-pick");
  state.current = s.number;
  S2.savedScroll = S2.scrollEl.scrollTop;
  await curtainClose();
  goToScene(3);
}

// 카드를 화면 가운데로 부드럽게 옮기기
async function centerCard(slot) {
  const top = slot.offsetTop + slot.offsetHeight / 2 - STAGE_H / 2;
  S2.scrollEl.scrollTo({ top, behavior: "smooth" });
  await wait(950);
}

// 힌트: 아직 못 채운 조건에 맞는 학생이 먼저 찾아와요 (10번째 면담부터)
function clearKnock() {
  S2.gridEl.querySelectorAll(".knock").forEach((c) => {
    c.classList.remove("knock");
    c.querySelector(".ask-bubble").textContent = "이 학생을 면담할까?";
  });
}
async function showKnock(run) {
  const missing = missingConditions();
  const left = CARDS_DATA.students.filter((s) => !state.interviewed.includes(s.number));
  const fits = left.filter((s) => missing.some((c) => c.test(s)));
  if (!fits.length) return;
  const pick = fits.find((s) => s.key_student) || fits[Math.floor(Math.random() * fits.length)];
  const slot = slotOf(pick.number);
  await wait(500);
  await centerCard(slot);
  while (!slot.classList.contains("ready")) { await wait(200); if (!isCurrent(run)) return; }
  slot.classList.add("knock");
  slot.querySelector(".ask-bubble").textContent = HINT_LINES[pick.number] || HINT_DEFAULT;
}

// 선택 창
function askModal(title, text, buttons) {
  const modal = document.getElementById("modal");
  modal.innerHTML = `<div class="modal-box"><h2>${title}</h2><p>${text}</p><div class="row"></div></div>`;
  return new Promise((resolve) => {
    buttons.forEach(([label, value, cls]) => {
      const b = html(`<button class="btn ${cls || ""}">${label}</button>`);
      b.onclick = () => { modal.classList.remove("show"); resolve(value); };
      modal.querySelector(".row").appendChild(b);
    });
    modal.classList.add("show");
    SFX.play("modal-pop");
  });
}

// 면담 진행 표시 (Scene2 오른쪽 위): 채운 면담 조건 수만 보여줘요 (어떤 조건인지는 비밀)
function updateInterviewMeter(animate) {
  let m = document.getElementById("s2-meter");
  if (!m) {
    m = html(`<div id="s2-meter"><div class="mt-row">면담 진행 <span class="mt-dots"></span> <span class="mt-num"></span></div><div class="mt-msg"></div></div>`);
    document.getElementById("scene2").appendChild(m);
  }
  const total = CONDITIONS.length, done = total - missingConditions().length;
  const before = m.querySelectorAll(".mt-dots i.on").length;
  m.querySelector(".mt-dots").innerHTML = CONDITIONS.map((_, i) =>
    `<i class="${i < done ? "on" : ""}${animate && i >= before && i < done ? " pop" : ""}"></i>`).join("");
  m.querySelector(".mt-num").textContent = `${done} / ${total}`;
  m.querySelector(".mt-msg").textContent = done >= total
    ? "면담 조건을 모두 채웠어요!"
    : `아직 만나지 못한 유형의 학생이 ${total - done}가지 남았어요`;
  if (animate && done > before) SFX.play("count-tick");
}

async function scene2(el, run) {
  if (!S2.built) buildCards();
  updateInterviewMeter(false);
  S2.scrollEl.scrollTop = S2.savedScroll;
  if (state.justFinished === null) return;

  // 면담을 마치고 돌아왔을 때
  const n = state.justFinished;
  state.justFinished = null;
  S2.busy = true;                                 // 뒤집는 동안은 카드를 누를 수 없어요
  await curtainOpen();
  const slot = slotOf(n);
  await wait(200);
  await centerCard(slot);
  slot.classList.add("done");                     // 카드 뒤집기
  SFX.play("card-flip");
  await wait(1100);
  S2.busy = false;
  if (!isCurrent(run)) return;

  updateInterviewMeter(true);
  if (conditionsMet()) {
    const allDone = state.interviewed.length >= 20;
    const answer = await askModal("면담을 종료할까?",
      allDone ? "모든 학생을 면담했어요." : `지금까지 ${state.interviewed.length}명을 면담했어요.`,
      allDone ? [["면담 종료", true, "red"]] : [["아니, 더 할래", false], ["응, 종료하자", true, "red"]]);
    if (answer) { await fadeToBlack(1200); goToScene(4); }
  } else if (state.interviewed.length >= 9) {
    showKnock(run);
  }
}

/* =========================================================
   교수 연구실 (Scene3·4 공통 배경)
   ========================================================= */
function buildOffice(el) {
  el.append(
    html(`<img class="full" src="${A}bg/mint.jpg" alt="">`),
    // 의자 (코드로 그림)
    html(`<svg class="abs" style="left:1270px;top:380px;z-index:1" width="190" height="350" viewBox="0 0 190 350">
      <g fill="none" stroke="#1b1e22" stroke-linecap="round" stroke-linejoin="round">
        <path d="M150 12 C168 10 178 20 176 40 L170 190" stroke-width="20"/>
        <path d="M150 12 C138 14 136 24 138 40 L146 190" stroke-width="10"/>
        <path d="M20 200 L172 196" stroke-width="22"/>
        <path d="M40 206 L30 330 M150 206 L158 330" stroke-width="10"/>
        <path d="M30 330 L30 338 M158 330 L158 338" stroke="#8e98a0" stroke-width="10"/>
      </g>
      <path d="M154 30 L150 170" stroke="#3a4148" stroke-width="3" fill="none"/>
    </svg>`),
    html(`<img class="abs" src="${A}chars/prof/seated.webp" style="left:1185px;top:85px;height:665px;z-index:2" alt="교수">`),
    html(`<img class="abs" src="${A}furniture/desk_side.webp" style="left:952px;top:245px;width:263px;height:551px;z-index:3" alt="">`)
  );
}

/* =========================================================
   Scene3 면담
   ========================================================= */
async function scene3(el, run) {
  const s = student(state.current);
  const key = "s" + s.number;
  await preload([A + "bg/mint.jpg", A + "chars/prof/seated.webp", A + "furniture/desk_side.webp", ...Walker.sources(key)]);
  buildOffice(el);
  const log = html(`<div class="bubble-log"></div>`);
  el.appendChild(log);

  // 학생: 왼쪽에서 걸어 들어와 교수 앞에서 측면으로 멈춰요
  const H = 560;
  const w = (WALK[key].frameW * H) / WALK[key].frameH;
  // glide 2: 다리 움직이는 속도는 그대로 두고, 한 걸음에 2배 멀리 미끄러지듯 → 걸어 들어오고 나가는 시간이 절반
  const walker = new Walker(el, key, { height: H, footY: 795, x: -w - 10, z: 4, glide: 1.75, sound: "step-kid", soundVol: 0.5 });
  await curtainOpen();
  await walker.walkTo(Math.min(700 - w / 2, 935 - w * 0.85));
  await wait(400);

  // 질문과 답 3번
  for (let i = 0; i < 3; i++) {
    addBubble(log, { side: "prof", name: "교수", text: QUESTIONS[i] });
    await waitClick();
    if (!isCurrent(run)) return;
    addBubble(log, { side: "stu", name: s.name_ko, text: ANSWERS[s.number][i] });
    await waitClick();
    if (!isCurrent(run)) return;
  }

  // 끝: 말풍선 사라지고, 교수가 이 학생을 평가해요 (js/ending.js)
  await hide(log, 500);
  const thought = await askJudgment(el, s.number, run);
  if (!isCurrent(run)) return;
  // 교수의 면담 종료 대사 (data/interview.js의 FAREWELL_LINES): 생각 풍선 바로 아래에 떠요 → 클릭하면 둘 다 사라져요
  await wait(500);
  const bye = html(`<div class="judge-say"></div>`);
  bye.style.top = (thought ? thought.offsetTop + thought.offsetHeight + 44 : 70) + "px";
  el.appendChild(bye);
  addBubble(bye, { side: "prof", name: "교수", text: FAREWELL_LINES[s.number] || "네, 가보세요." });
  await waitClick();
  if (!isCurrent(run)) return;
  await Promise.all([hide(bye, 400), thought ? hide(thought, 400) : null]);
  bye.remove();
  if (thought) { thought._ro?.disconnect(); thought.remove(); }
  // 학생은 왼쪽으로 걸어 나가요 (좌우반전)
  await walker.walkTo(-w - 20);
  state.interviewed.push(s.number);
  state.justFinished = s.number;
  state.current = null;
  await curtainClose();
  goToScene(2);
}

/* =========================================================
   Scene4 검색해볼 결심 (생각 구름)
   ========================================================= */
async function scene4(el, run) {
  await preload([A + "bg/mint.jpg", A + "chars/prof/seated.webp", A + "furniture/desk_side.webp"]);
  buildOffice(el);

  // 생각 말풍선 (Scene3 면담 말풍선과 같은 디자인)
  const bubble = html(`<div class="bubble prof think"><span class="who">교수</span><p></p></div>`);
  el.appendChild(bubble);
  const text = bubble.querySelector("p");

  await fadeFromBlack(1000);
  await wait(600);
  bubble.classList.add("on");
  SFX.play("thought-pop");
  await wait(450);
  await typeText(text, "AI가 정말 그렇게 심각하다고?", 60);
  text.appendChild(document.createElement("br"));
  const second = document.createElement("span");
  text.appendChild(second);
  await typeText(second, "검색해볼까?", 70);
  await waitClick();
  if (!isCurrent(run)) return;
  await fadeToBlack();
  goToScene(5);
}

/* =========================================================
   Scene5 기사 검색 (모니터 안)
   ========================================================= */
// 기사 창을 닫은 뒤 보이는 "업무 중인 컴퓨터" 바탕화면 (아이콘·성적표·문서·메모·작업 표시줄)
const DESKTOP_HTML = (() => {
  const icons = [["📁", "강의자료"], ["📁", "연구"], ["📊", "성적처리"], ["📄", "회의록_11월"], ["🗑️", "휴지통"]]
    .map(([i, t]) => `<div class="d-icon"><span>${i}</span>${t}</div>`).join("");
  const rows = [["2021001", "김○○", 28, 31, 18], ["2021014", "이○○", 25, 22, 15], ["2022007", "박○○", 30, 33, 19],
    ["2022019", "최○○", 19, 24, 12], ["2022031", "정○○", 27, 29, 17], ["2023002", "강○○", 22, 0, 0],
    ["2023011", "윤○○", 31, 35, 20], ["2023026", "한○○", 0, 0, 0]]
    .map(([id, nm, a, b, c], r) => `<tr><td>${r + 2}</td><td>${id}</td><td>${nm}</td><td>${a || ""}</td><td>${b || ""}</td><td>${c || ""}</td>
      <td>${a && b ? a + b + c : ""}</td></tr>`).join("");
  const lines = [92, 100, 86, 97, 64, 0, 100, 94, 88, 72].map((w) => (w ? `<i style="width:${w}%"></i>` : `<br>`)).join("");
  return `<div class="desktop">
    <div class="d-icons">${icons}</div>
    <div class="d-win sheet"><div class="d-bar"><b></b><b></b><b></b>2학기_성적처리_최종.xlsx</div>
      <div class="d-tool">파일 · 홈 · 삽입 · 수식 · 데이터</div>
      <table><tr><th></th><th>학번</th><th>이름</th><th>중간</th><th>기말</th><th>과제</th><th>합계</th></tr>${rows}</table></div>
    <div class="d-win doc"><div class="d-bar"><b></b><b></b><b></b>연구계획서_수정(3).hwp</div>
      <div class="d-page"><h4>1. 연구의 필요성</h4>${lines}<span class="d-cursor"></span></div></div>
    <div class="d-memo"><b>오늘 할 일</b>☐ 성적 입력 마감 (금)<br>☐ 학과 회의 자료<br>☐ 논문 심사 의견서<br>☑ 학생 면담</div>
    <div class="d-task"><span class="d-start">⊞</span><span class="on">📊</span><span class="on">📝</span><span>🌐</span><span>✉️</span><span class="d-clock">오후 4:38</span></div>
  </div>`;
})();

async function scene5(el, run) {
  await preload([A + "bg/watercolor.jpg", A + "monitor/monitor.webp"]);
  el.append(
    html(`<img class="full" src="${A}bg/watercolor.jpg" alt="">`),
    html(`<div class="monitor-wrap">
        <div class="screen">
          <div class="win">
            <div class="win-bar"><div class="addr">가상검색 · 웹 검색</div><button class="xbtn" title="닫기">✕</button></div>
            <div class="win-body"></div>
          </div>
        </div>
        <img class="monitor-frame" src="${A}monitor/monitor.webp" alt="">
      </div>`),
    html(`<p class="abs" style="left:0;width:1456px;top:784px;text-align:center;font-size:17px;color:#3f5a4e;opacity:0" id="s5-tip">
      기사 제목을 눌러 읽어 볼 수 있어요 · 다 봤으면 화면의 ✕를 눌러 창을 닫아요</p>`)
  );
  const screen = $(".screen", el);
  const win = $(".win", el);
  const body = $(".win-body", el);
  const xbtn = $(".xbtn", el);
  await fadeFromBlack(800);

  // 15초 동안 아무것도 안 누르면 X가 깜빡여요
  let idle;
  const resetIdle = () => {
    clearTimeout(idle);
    xbtn.classList.remove("blink");
    idle = setTimeout(() => isCurrent(run) && xbtn.classList.add("blink"), 15000);
  };
  screen.addEventListener("pointerdown", resetIdle);

  // ① 검색창에 타이핑
  const searchPage = () => `
    <div class="search-logo">가상<span>검색</span></div>
    <div class="search-box"><span class="q"></span><span class="caret"></span></div>
    <div class="results"></div>`;
  body.innerHTML = searchPage();
  await wait(700);
  const keys = setInterval(() => SFX.play("key-type", { volume: 0.7 }), 620);   // 검색어 치는 동안 타다닥
  SFX.play("key-type", { volume: 0.7 });
  await typeText($(".q", body), SEARCH_QUERY, 180);
  clearInterval(keys);
  await wait(500);

  // ② 검색 결과 3개
  const showResults = (animate) => {
    body.innerHTML = searchPage();
    $(".q", body).textContent = SEARCH_QUERY;
    const box = $(".results", body);
    ARTICLES.forEach((a, i) => {
      const r = html(`<div class="result clickable"><div class="src">가상일보 · 기사 ${i + 1}</div><h3></h3><p></p></div>`);
      $("h3", r).textContent = a.title;
      $("p", r).textContent = a.summary;
      r.onclick = () => { SFX.play("mouse-click"); openArticle(i); };
      box.appendChild(r);
      if (animate) setTimeout(() => r.classList.add("on"), 250 + i * 350);
      else r.classList.add("on");
    });
  };
  // ③ 기사 상세 → 되돌아가기
  const openArticle = (i) => {
    const a = ARTICLES[i];
    const art = html(`<div class="article">
        <span class="back-link clickable">← 되돌아가기</span>
        <h1></h1><h2></h2><div class="by"></div><div class="paras"></div>
        <span class="back-link clickable">← 되돌아가기</span>
      </div>`);
    $("h1", art).textContent = a.title;
    $("h2", art).textContent = a.subtitle;
    $(".by", art).textContent = a.byline;
    a.body.forEach((p) => {
      if (typeof p === "string") {
        const el = document.createElement("p"); el.textContent = p; $(".paras", art).appendChild(el);
      } else {
        const t = document.createElement("table");
        p.table.forEach((row, ri) => {
          const tr = document.createElement("tr");
          row.forEach((c) => { const td = document.createElement(ri ? "td" : "th"); td.textContent = c; tr.appendChild(td); });
          t.appendChild(tr);
        });
        $(".paras", art).appendChild(t);
      }
    });
    art.querySelectorAll(".back-link").forEach((b) => (b.onclick = () => { SFX.play("mouse-click"); showResults(false); }));
    body.innerHTML = "";
    body.appendChild(art);
    body.scrollTop = 0;
  };
  showResults(true);
  resetIdle();
  await wait(1500);
  show($("#s5-tip", el), 800);

  // ④ X → 메신저
  await new Promise((res) => (xbtn.onclick = res));
  SFX.play("window-close");
  clearTimeout(idle);
  win.classList.add("closing");
  hide($("#s5-tip", el), 300);
  await wait(400);
  win.remove();
  screen.appendChild(html(DESKTOP_HTML));
  await wait(700);
  const msg = html(`<div class="messenger">
      <div class="m-top">메신저</div>
      <div class="m-body"><div class="m-name">학과장님</div><div class="m-msg"><span class="dots"><span></span><span></span><span></span></span></div></div>
    </div>`);
  screen.appendChild(msg);
  await wait(1600);
  $(".m-msg", msg).textContent = "지금 내 연구실로 오게";        // ⑤ 학과장님 메시지
  SFX.play("msg-ping");
  $(".m-msg", msg).animate([{ transform: "scale(.9)" }, { transform: "none" }], { duration: 250 });
  await wait(900);
  await waitClick();
  if (!isCurrent(run)) return;
  await fadeToBlack();
  goToScene(6);
}

/* =========================================================
   Scene6 학과장실로 이동 / Scene8 연구실로 복귀 (복도)
   ========================================================= */
async function hallwayWalk(el, run, fromX, toX, next) {
  await preload([A + "bg/hallway.jpg", ...Walker.sources("prof")]);
  el.appendChild(html(`<img class="full" src="${A}bg/hallway.jpg" alt="">`));
  const prof = new Walker(el, "prof", { height: 600, footY: 800, x: fromX, ms: 100, glide: 1.75 });   // 다리 속도 그대로, 1.75배 미끄러지듯
  // "넘어가기" 버튼: 누르면 걷기를 멈추고 바로 다음 장면으로
  const skip = html(`<button class="skip-btn clickable" type="button">넘어가기 ▶▶</button>`);
  el.appendChild(skip);
  const skipped = new Promise((r) => (skip.onclick = (e) => { e.stopPropagation(); SFX.play("skip-click"); r(); }));
  await fadeFromBlack(700);
  const steps = setInterval(() => SFX.play("step", { volume: 0.5 }), prof.ms * WALK.prof.frames / 2);   // 한 걸음마다 톡
  await Promise.race([prof.walkTo(toX), skipped]);
  clearInterval(steps);
  if (!isCurrent(run)) return;
  skip.disabled = true;
  await fadeToBlack(800);
  goToScene(next);
}
// Scene6: 오른쪽 → 왼쪽 (교수 걷기 원본 방향)
const scene6 = (el, run) => hallwayWalk(el, run, 1456, -290, 7);
// Scene8: 왼쪽 → 오른쪽 (좌우반전)
const scene8 = (el, run) => hallwayWalk(el, run, -290, 1456, 9);

/* =========================================================
   영상 + 말풍선 (Scene7·9 공통)
   ========================================================= */
// sfx: { name, at } → 영상 at초에 그 소리를 내요. popSound: 말풍선이 뜰 때 소리 (null이면 조용히)
async function playVideo(el, run, src, speechHTML, speechAt = 900, hideAt = null, { sfx = null, popSound = "bubble-pop" } = {}) {
  const v = html(`<video class="full" src="${src}" muted playsinline preload="auto" style="object-fit:cover"></video>`);
  el.appendChild(v);
  await new Promise((r) => { v.oncanplay = r; v.onerror = r; setTimeout(r, 4000); });
  await fadeFromBlack(700);
  const ended = new Promise((r) => { v.onended = r; setTimeout(r, 7000); });
  v.play().catch(() => {});
  if (sfx) {
    const fire = () => { if (v.currentTime >= sfx.at) { v.removeEventListener("timeupdate", fire); if (isCurrent(run)) SFX.play(sfx.name); } };
    v.addEventListener("timeupdate", fire);
  }
  await wait(speechAt);
  const sp = html(speechHTML);
  sp.style.opacity = 0;
  el.appendChild(sp);
  if (popSound) SFX.play(popSound);
  show(sp, 400);
  // hideAt(영상 몇 초)이 정해져 있으면 그때 말풍선이 사라져요 (음수면 "영상 끝에서 몇 초 전")
  if (hideAt !== null) {
    const check = () => { if (v.currentTime >= (hideAt < 0 ? v.duration + hideAt : hideAt)) { v.removeEventListener("timeupdate", check); hide(sp, 400); } };
    v.addEventListener("timeupdate", check);
  }
  await ended;
  await waitClick(200);
}

/* =========================================================
   Scene7 꾸중 (학과장님)
   ========================================================= */
async function scene7(el, run) {
  el.style.background = "#eef3ee";
  await playVideo(el, run, A + "video/s7.mp4",
    `<div class="speech tail-right" style="left:40px;top:68px;max-width:600px">
       <span class="who">학과장님</span>옆 연구실 교수는 AI 잘 써서 벌써 이번 주 일을 끝냈는데, 자네는 뭔가!
     </div>`, 900, 3.2,   // 0.9초에 나타나고, 영상 3.2초에 사라져요 (원래 4.2초에서 1초 앞당김)
    { sfx: { name: "boss-anger", at: 0.55 }, popSound: null });   // 학과장이 일어나기 시작할 때(0.55초) 분노 소리, 띠롱은 빼요
  if (!isCurrent(run)) return;
  await fadeToBlack();
  goToScene(8);
}

/* =========================================================
   Scene9 밤샘 결심
   ========================================================= */
async function scene9(el, run) {
  el.style.background = "#000";
  const imgs = ["s9_1", "s9_2", "s9_3"].map((n) =>
    html(`<img class="full" src="${A}text/${n}.webp" alt="" style="opacity:0;z-index:30">`));
  await preload(imgs.map((i) => i.src));
  el.append(...imgs);
  fader.style.opacity = 0;          // 검은 배경이라 바로 시작

  for (const img of imgs.slice(0, 2)) {
    SFX.play("text-in"); await show(img, 800); await wait(1270); await hide(img, 800); await wait(200);   // 1.5배 빠르게
  }
  if (!isCurrent(run)) return;
  // 분노하는 교수 영상
  fader.style.transition = "none"; fader.style.opacity = 1;
  el.appendChild(html(`<img class="full" src="${A}bg/watercolor.jpg" alt="">`));
  await playVideo(el, run, A + "video/s9.mp4",
    `<div class="speech tail-right" style="left:40px;top:68px;max-width:560px">
       <span class="who">교수</span>AI 못 써도 돼! 밤새서 하면 그 정도는 나도 할 수 있어! 그거 별거 아니야!
     </div>`, 700, -1);   // 0.7초에 나타나고, 영상이 끝나기 1초 전에 사라져요
  if (!isCurrent(run)) return;
  await fadeToBlack(800);
  // 마지막 글귀 (검은 화면)
  [...el.children].forEach((c) => { if (!imgs.includes(c)) c.remove(); });
  fader.style.opacity = 0;
  await show(imgs[2], 800); await wait(1330); await hide(imgs[2], 800);   // 1.5배 빠르게
  if (!isCurrent(run)) return;
  fader.style.transition = "none"; fader.style.opacity = 1;
  goToScene(10);
}

/* =========================================================
   Scene10 밤샘과 시간 손해 (교실+복도 레이어)
   ========================================================= */
// 시간(0~24) → 하늘 위색, 아래색, 덮개(r,g,b,투명도)  — demo.html과 같은 값
const SKY_KEYS = [
  [0,   [14,20,44],   [38,50,84],    [14,20,48,0.55]],
  [4.5, [18,24,52],   [52,62,98],    [14,20,48,0.52]],
  [6,   [70,84,128],  [240,186,156], [80,60,110,0.24]],
  [7.5, [140,196,222],[240,226,206], [120,90,80,0.08]],
  [9,   [146,204,226],[214,238,236], [0,0,0,0]],
  [12,  [112,186,220],[198,232,240], [0,0,0,0]],
  [16,  [130,190,218],[226,234,220], [130,100,60,0.05]],
  [18,  [92,100,150], [250,160,110], [150,80,40,0.17]],
  [19.3,[40,46,92],   [120,90,120],  [40,30,70,0.38]],
  [21,  [16,22,48],   [42,56,90],    [14,20,48,0.55]],
  [24,  [14,20,44],   [38,50,84],    [14,20,48,0.55]],
];
const WINDOWS = [[468,112,664,318],[1194,112,1390,318]];
const ROOM_R = [912,84,1426,470];

function makeSky(skyCanvas, tintCanvas, sun, moon) {
  const sky = skyCanvas.getContext("2d"), tint = tintCanvas.getContext("2d");
  const mix = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
  const rgb = (c) => `rgb(${c.map(Math.round).join(",")})`;
  const at = (h) => {
    for (let i = 0; i < SKY_KEYS.length - 1; i++) {
      const [h0, t0, b0, c0] = SKY_KEYS[i], [h1, t1, b1, c1] = SKY_KEYS[i + 1];
      if (h >= h0 && h <= h1) { let u = (h - h0) / (h1 - h0); u = u * u * (3 - 2 * u); return [mix(t0, t1, u), mix(b0, b1, u), mix(c0, c1, u)]; }
    }
  };
  return (h) => {
    const [top, bot, [r, g, b, a]] = at(h);
    const grd = sky.createLinearGradient(0, 0, 0, 816);
    grd.addColorStop(0, rgb(top)); grd.addColorStop(1, rgb(bot));
    sky.fillStyle = grd; sky.fillRect(0, 0, 1456, 816);
    for (const [x0, y0, x1, y1] of WINDOWS) {
      if (h >= 5.6 && h <= 18.6) {                                      // 해
        const u = (h - 5.6) / 13, cx = x0 - 20 + (x1 - x0 + 40) * u, cy = y1 + 30 - (y1 - y0 + 10) * Math.sin(Math.PI * u);
        sky.drawImage(sun, cx - 46, cy - 46, 92, 92);
      }
      const mh = ((h - 18.5) % 24 + 24) % 24;
      if (mh <= 11.5) {                                                 // 달
        const u = mh / 11.5, cx = x0 - 10 + (x1 - x0 + 20) * u, cy = y1 + 26 - (y1 - y0 + 4) * Math.sin(Math.PI * u);
        sky.globalAlpha = Math.min(1, Math.min(mh, 11.5 - mh) / 1.2);
        sky.drawImage(moon, cx - 26, cy - 26, 52, 52); sky.globalAlpha = 1;
      }
    }
    tint.clearRect(0, 0, 1456, 816);
    tint.fillStyle = `rgba(${r},${g},${b},${a})`; tint.fillRect(0, 0, 1456, 816);
    if (h >= 20 || h < 5) {                                             // 밤: 오른쪽 방만 불 켜짐
      const [x0, y0, x1, y1] = ROOM_R; tint.clearRect(x0, y0, x1 - x0, y1 - y0);
      tint.fillStyle = `rgba(${r},${g},${b},${a * 0.22})`; tint.fillRect(x0, y0, x1 - x0, y1 - y0);
    }
    for (const [x0, y0, x1, y1] of WINDOWS) tint.clearRect(x0, y0, x1 - x0, y1 - y0);   // 하늘은 덮지 않음
  };
}

async function scene10(el, run) {
  // 복도에 올 학생 5명: 면담했던 학생부터
  const five = [...new Set([...state.interviewed, ...CARDS_DATA.students.map((s) => s.number)])].slice(0, 5);
  // 그 뒤 복도를 지나가는 학생 4명 (5명과 겹치지 않게)
  const passNums = [...new Set([2, 11, 19, 7, ...CARDS_DATA.students.map((s) => s.number)])]
    .filter((n) => !five.includes(n)).slice(0, 4);
  const P = A + "layers/";
  await preload([A + "chars/rival/relax_coffee.webp", A + "chars/rival/relax_smile.webp", P + "back_rooms.webp", P + "hallway_wall.webp", P + "glass.webp", P + "door_L.webp", P + "door_R.webp",
    P + "sun.webp", P + "moon.webp", A + "furniture/desk_left.webp", A + "furniture/desk_right.webp",
    ...["head", "body", "armL", "armR"].map((k) => A + "chars/prof/working_" + k + ".webp"), A + "chars/prof/sleeping.webp", ...["body", "armL", "armR"].map((k) => A + "chars/rival/seated_" + k + ".webp"),
    ...Walker.sources("rival"), ...[...five, ...passNums].flatMap((n) => Walker.sources("s" + n))]);

  const sky = html(`<canvas class="full" width="1456" height="816" style="z-index:1"></canvas>`);
  const tint = html(`<canvas class="full" width="1456" height="816" style="z-index:9;pointer-events:none"></canvas>`);
  // 일하는 교수: 몸 + 왼팔 + 오른팔 세 장을 겹쳐서, 팔만 팔꿈치를 중심으로 까딱까딱 (타자 치는 모습)
  const profWork = html(`<div class="abs working" style="left:925px;top:205px;height:257px;width:144px;z-index:4">
    <img class="wk-head" src="${A}chars/prof/working_head.webp" alt="">
    <img class="wk-body" src="${A}chars/prof/working_body.webp" alt="">
    <img class="wk-arm wk-l" src="${A}chars/prof/working_armL.webp" alt="">
    <img class="wk-arm wk-r" src="${A}chars/prof/working_armR.webp" alt=""></div>`);
  // 의자 (뒤에서 본 사무용 의자: 등받이·방석·기둥·바퀴 다리). cx = 가운데, seat = 방석 높이, floor = 바닥 높이
  const chair = (cx, seat, floor, w) => html(`<svg class="abs chair" style="left:${cx - w / 2 - 4}px;top:${seat - 46}px;z-index:4"
    width="${w + 8}" height="${floor - seat + 50}" viewBox="${-w / 2 - 4} ${-46} ${w + 8} ${floor - seat + 50}">
    <rect x="${-w * 0.32}" y="-44" width="${w * 0.64}" height="40" rx="9" fill="#2a2e36" stroke="#14161a" stroke-width="2"/>
    <rect x="${-w * 0.32 + 6}" y="-38" width="${w * 0.64 - 12}" height="4" rx="2" fill="#3c424d"/>
    <rect x="-4" y="-6" width="8" height="8" fill="#1b1d22"/>
    <rect x="${-w / 2}" y="0" width="${w}" height="9" rx="4" fill="#23262d" stroke="#14161a" stroke-width="2"/>
    <rect x="-3.5" y="9" width="7" height="${floor - seat - 21}" fill="#1b1d22"/>
    <path d="M0 ${floor - seat - 12} L${-w * 0.42} ${floor - seat - 4} M0 ${floor - seat - 12} L${w * 0.42} ${floor - seat - 4}
      M0 ${floor - seat - 12} L${-w * 0.16} ${floor - seat - 2} M0 ${floor - seat - 12} L${w * 0.16} ${floor - seat - 2}"
      stroke="#1b1d22" stroke-width="5" stroke-linecap="round"/>
    ${[-0.42, -0.16, 0.16, 0.42].map((k) => `<circle cx="${w * k}" cy="${floor - seat}" r="3.5" fill="#111"/>`).join("")}
  </svg>`);
  const profChair = chair(981, 393, 462, 104);
  // 모니터 화면 켜기: 책상 그림의 검은 화면 자리에 밝은 화면 + 글줄이 천천히 올라가요 (일하는 동안)
  const screenLines = () => {
    const W = [92, 70, 84, 40, 96, 78, 60, 88, 52, 90, 74, 66];
    const one = W.map((w, i) => `<i style="width:${w}%;${i % 4 === 3 ? "background:#7fa6c9" : ""}"></i>`).join("");
    return `<div class="scr-lines">${one}${one}</div>`;
  };
  const profScreen = html(`<div class="abs mon-screen" style="left:987px;top:254px;width:72px;height:44px">${screenLines()}</div>`);
  // 동료 교수 모니터: AI 채팅 화면 (내 질문은 오른쪽 파랑, AI 답은 왼쪽 보라 — 작게 반복해서 올라가요)
  const aiChatLines = () => {
    const R = [[0, 46], [1, 80], [1, 64], [0, 38], [1, 86], [1, 52], [0, 44], [1, 74], [1, 60]];
    const one = R.map(([ai, w]) => `<i class="${ai ? "ai" : "me"}" style="width:${w}%"></i>`).join("");
    return `<div class="scr-lines ai-chat">${one}${one}</div>`;
  };
  const rivalScreen = html(`<div class="abs mon-screen" style="left:233px;top:272px;width:75px;height:40px;opacity:0">${aiChatLines()}</div>`);
  // 초반 '열정 오오라': 교수 뒤에서 일렁이는 불꽃. 밤이 깊어질수록 사그라들어요
  const aura = html(`<canvas class="abs aura" width="320" height="360" style="left:822px;top:118px;z-index:4;opacity:.7" alt=""></canvas>`);   // opacity .7 = 이전보다 옅게(70%)
  const actx = aura.getContext("2d");
  const drawAura = (t, k) => {                 // k: 세기 0~1
    actx.clearRect(0, 0, 320, 360);
    if (k <= 0) return;
    const cx = 162, cy = 215, rx = 66, ry = 92;    // 몸 윤곽 바로 안쪽에서 불꽃이 솟아요
    const glow = actx.createRadialGradient(cx, cy - 10, 20, cx, cy - 10, 170);
    glow.addColorStop(0, `rgba(255,190,80,${0.45 * k})`); glow.addColorStop(1, "rgba(255,120,40,0)");
    actx.fillStyle = glow; actx.fillRect(0, 0, 320, 360);
    const N = 21;
    for (let layer = 0; layer < 2; layer++) {          // 바깥 주황 불꽃 → 안쪽 노란 불꽃
      for (let j = 0; j < N; j++) {
        const a = Math.PI * (0.88 + (j / (N - 1)) * 1.24) + (layer ? 0.06 : 0);   // 왼쪽 어깨 → 머리 위 → 오른쪽 어깨
        const n = Math.sin(t / 90 + j * 2.3 + layer) * 0.5 + Math.sin(t / 53 + j * 5.1) * 0.5;
        const len = (layer ? 34 : 58) * (0.75 + 0.35 * n) * (0.55 + 0.45 * k) * (0.8 + 0.2 * Math.abs(Math.sin(a)));
        const bx = cx + Math.cos(a) * rx, by = cy + Math.sin(a) * ry;
        const nx = Math.cos(a) * 0.7, ny = Math.sin(a) - 1.1;              // 불꽃은 바깥+위쪽으로
        const nl = Math.hypot(nx, ny), ux = nx / nl, uy = ny / nl;
        const sway = Math.sin(t / 120 + j) * 6;
        const tx = bx + ux * len - uy * sway, ty = by + uy * len + ux * sway;
        const w = layer ? 9 : 14;
        actx.beginPath();
        actx.moveTo(bx + uy * w, by - ux * w);
        actx.quadraticCurveTo(bx + ux * len * 0.5 + uy * w * 0.9, by + uy * len * 0.5 - ux * w * 0.9, tx, ty);
        actx.quadraticCurveTo(bx + ux * len * 0.5 - uy * w * 0.9, by + uy * len * 0.5 + ux * w * 0.9, bx - uy * w, by + ux * w);
        actx.closePath();
        actx.fillStyle = layer ? `rgba(255,226,110,${0.85 * k})` : `rgba(255,128,40,${0.7 * k})`;
        actx.fill();
      }
    }
  };
  const rivalChair = chair(246, 402, 466, 98);
  // 잠든 교수는 옆모습이라, 옆에서 본 의자로 바꿔 끼워요 (등받이가 등 뒤에 비스듬히)
  const profChairSide = html(`<svg class="abs chair" style="left:900px;top:330px;z-index:4;display:none" width="120" height="140" viewBox="900 330 120 140">
    <line x1="983" y1="390" x2="1001" y2="343" stroke="#14161a" stroke-width="15" stroke-linecap="round"/>
    <line x1="983" y1="390" x2="1001" y2="343" stroke="#2a2e36" stroke-width="11" stroke-linecap="round"/>
    <rect x="916" y="388" width="72" height="9" rx="4" fill="#23262d" stroke="#14161a" stroke-width="2"/>
    <rect x="949" y="397" width="7" height="51" fill="#1b1d22"/>
    <line x1="924" y1="453" x2="982" y2="453" stroke="#1b1d22" stroke-width="5" stroke-linecap="round"/>
    <circle cx="924" cy="459" r="3.5" fill="#111"/><circle cx="952" cy="459" r="3.5" fill="#111"/><circle cx="982" cy="459" r="3.5" fill="#111"/>
  </svg>`);
  const profSleep = html(`<img class="abs" src="${A}chars/prof/sleeping.webp" style="left:905px;top:210px;height:252px;z-index:4;display:none" alt="">`);
  // 옆 연구실 교수(앉은 뒷모습)도 몸 + 왼팔 + 오른팔 세 장: 앉은 뒤부터 타자를 쳐요
  const rivalSeat = html(`<div class="abs rival-seat" style="left:188px;top:220px;height:245px;width:127px;z-index:4;opacity:0">
    <img src="${A}chars/rival/seated_body.webp" alt="">
    <img class="rv-l" src="${A}chars/rival/seated_armL.webp" alt="">
    <img class="rv-r" src="${A}chars/rival/seated_armR.webp" alt=""></div>`);
  // 업무를 끝낸 동료 교수: 몸을 돌려 옆모습으로 쉬는 그림 2장 (커피 → 미소), 옆에서 본 의자
  const RX = 188, RY = 220, RH = 245, RW = 127;          // 뒷모습(rivalSeat)과 같은 자리·같은 크기
  const rivalRelax = html(`<div class="abs rival-relax" style="left:${RX}px;top:${RY}px;width:${RW}px;height:${RH}px;z-index:4;opacity:0">
    <div class="rr-body">
      <img class="rr-coffee" src="${A}chars/rival/relax_coffee.webp" alt="">
      <img class="rr-smile" src="${A}chars/rival/relax_smile.webp" alt="" style="opacity:0">
      <div class="rr-steam"><i></i><i></i><i></i></div></div>
    <div class="rr-fx">
      <span class="rr-note n1">♪</span><span class="rr-note n2">♫</span><span class="rr-note n3">♪</span>
      <svg class="rr-lines" width="40" height="44" viewBox="0 0 40 44"><path d="M6 12 L18 4 M4 24 L20 22 M6 36 L18 42"/></svg>
      <svg class="rr-star s1" width="22" height="22" viewBox="-11 -11 22 22"><path d="M0-10 L2.6-2.6 L10 0 L2.6 2.6 L0 10 L-2.6 2.6 L-10 0 L-2.6-2.6Z"/></svg>
      <svg class="rr-star s2" width="16" height="16" viewBox="-11 -11 22 22"><path d="M0-10 L2.6-2.6 L10 0 L2.6 2.6 L0 10 L-2.6 2.6 L-10 0 L-2.6-2.6Z"/></svg>
      <svg class="rr-star s3" width="18" height="18" viewBox="-11 -11 22 22"><path d="M0-10 L2.6-2.6 L10 0 L2.6 2.6 L0 10 L-2.6 2.6 L-10 0 L-2.6-2.6Z"/></svg>
    </div></div>`);
  const RS = RY + 205, RF = 466, RC = RX + 52;           // 방석 높이, 바닥, 의자 가운데
  const rivalChairSide = html(`<svg class="abs chair" style="left:${RC - 70}px;top:${RS - 60}px;z-index:4;opacity:0" width="130" height="${RF - RS + 70}" viewBox="${RC - 70} ${RS - 60} 130 ${RF - RS + 70}">
    <line x1="${RC - 34}" y1="${RS + 2}" x2="${RC - 54}" y2="${RS - 50}" stroke="#14161a" stroke-width="15" stroke-linecap="round"/>
    <line x1="${RC - 34}" y1="${RS + 2}" x2="${RC - 54}" y2="${RS - 50}" stroke="#2a2e36" stroke-width="11" stroke-linecap="round"/>
    <rect x="${RC - 38}" y="${RS}" width="72" height="9" rx="4" fill="#23262d" stroke="#14161a" stroke-width="2"/>
    <rect x="${RC - 4}" y="${RS + 9}" width="7" height="${RF - RS - 21}" fill="#1b1d22"/>
    <line x1="${RC - 29}" y1="${RF - 6}" x2="${RC + 29}" y2="${RF - 6}" stroke="#1b1d22" stroke-width="5" stroke-linecap="round"/>
    <circle cx="${RC - 29}" cy="${RF}" r="3.5" fill="#111"/><circle cx="${RC}" cy="${RF}" r="3.5" fill="#111"/><circle cx="${RC + 29}" cy="${RF}" r="3.5" fill="#111"/>
  </svg>`);
  const doorL = html(`<img class="abs door" src="${P}door_L.webp" style="left:28px;top:176px;z-index:7" alt="">`);
  const doorR = html(`<img class="abs door" src="${P}door_R.webp" style="left:754px;top:176px;z-index:7" alt="">`);
  const clock = html(`<div class="clock-tag">20:00</div>`);
  el.append(
    sky,
    html(`<img class="full" src="${P}back_rooms.webp" style="z-index:2" alt="">`),
    html(`<img class="abs" src="${A}furniture/desk_left.webp" style="left:188px;top:265px;width:272px;z-index:3" alt="">`),
    html(`<img class="abs" src="${A}furniture/desk_right.webp" style="left:903px;top:247px;width:269px;z-index:3" alt="">`),
    profScreen, rivalScreen, aura, profWork, profChairSide, profSleep, rivalSeat, profChair, rivalChair, rivalChairSide, rivalRelax,
    html(`<img class="full" src="${P}hallway_wall.webp" style="z-index:5" alt="">`),
    html(`<img class="full" src="${P}glass.webp" style="z-index:6" alt="">`),
    doorL, doorR, tint, clock
  );
  const sun = new Image(); sun.src = P + "sun.webp";
  const moon = new Image(); moon.src = P + "moon.webp";
  await Promise.all([sun.decode(), moon.decode()]).catch(() => {});
  const draw = makeSky(sky, tint, sun, moon);

  // 타자 치기: 왼손·오른손이 번갈아 톡톡 (가끔 잠깐 멈춤). '-'는 쉬는 박자
  const armL = profWork.querySelector(".wk-l"), armR = profWork.querySelector(".wk-r");
  const BEATS = "LRLRLL-RLRLR--LRRLRL-LRLR---";
  // 속도: 처음엔 열정적으로 아주 빠르게(한 박자 0.05초) → 밤이 깊을수록 느려져 아침엔 0.3초
  let typing = true, night = 0, beat = 0, last = 0, lastI = -1;   // night: 밤→아침 진행도 0~1
  const type = (t) => {
    if (!typing || !isCurrent(run)) return;
    const slow = night * night;                                    // 처음엔 천천히, 뒤로 갈수록 확 느려짐
    beat += last ? (t - last) / (50 + 250 * slow) : 0;
    last = t;
    const i = Math.floor(beat), f = beat - i;
    const who = BEATS[i % BEATS.length];
    if (i !== lastI) { lastI = i; if (who !== "-") SFX.play("type-tap", { volume: 0.35, gap: 40 }); }
    const press = Math.sin(Math.PI * f) ** 2 * (9 - 3 * slow);    // 힘도 조금씩 빠짐 (9도 → 6도)
    const drift = (k) => Math.sin(t / 700 + k) * 1.2 - 1.5;          // 쉬는 손은 살짝 떠서 흔들
    armL.style.transform = `rotate(${(who === "L" ? press : 0) + drift(0)}deg)`;
    armR.style.transform = `rotate(${(who === "R" ? press : 0) + drift(2)}deg)`;
    drawAura(t, Math.max(0, 1 - night / 0.45) ** 1.5);          // 밤 진행 45% 무렵이면 다 꺼짐
    requestAnimationFrame(type);
  };
  requestAnimationFrame(type);

  // ① 밤 20:00 → 아침 08:00 (약 7.5초)
  const H0 = 20, H1 = 32, DUR = 5000;     // 원래 15초 → 7.5초 → 다시 1.5배 빠르게(5초)
  draw(H0);
  await fadeFromBlack(1200);
  let lastHour = H0;
  await new Promise((done) => {
    const t0 = performance.now();
    const frame = (t) => {
      if (!isCurrent(run)) return done();
      const u = Math.min(1, (t - t0) / DUR);
      night = u;
      const h = H0 + (H1 - H0) * u;
      draw(h % 24);
      const hh = Math.floor(h) % 24, mm = Math.floor((h % 1) * 60);
      if (hh !== lastHour) { lastHour = hh; SFX.play("clock-tick", { volume: 0.5 }); }   // 한 시간마다 똑딱
      clock.textContent = `${pad2(hh)}:${pad2(Math.floor(mm / 10) * 10)}`;
      u < 1 ? requestAnimationFrame(frame) : done();
    };
    requestAnimationFrame(frame);
  });
  if (!isCurrent(run)) return;

  // ② 완전한 아침 → 꾸벅꾸벅 졸다가 잠들기 + zzz
  //   타자 멈춤 → 두 팔이 툭 떨어짐 → 머리 꾸벅(번쩍) → 더 깊이 꾸벅(번쩍) → 마지막엔 못 들고 → 잠든 그림으로 서서히
  await wait(500);
  typing = false;
  profScreen.classList.add("idle");                     // 화면은 켜진 채로 글줄만 멈춤
  const head = profWork.querySelector(".wk-head");
  const ease = "cubic-bezier(.45,0,.55,1)";
  for (const [a, deg] of [[armL, 15], [armR, 13]])
    a.animate([{ transform: a.style.transform || "rotate(0deg)" }, { transform: `rotate(${deg}deg)` }],
      { duration: 1100, easing: ease, fill: "forwards" });
  await wait(900);
  if (!isCurrent(run)) return;
  const nod = (down, hold, up, depth, back) => (back < depth / 2 && setTimeout(() => SFX.play("nod-jolt"), down + hold), head.animate([
    { transform: "translateY(0)" },
    { transform: `translateY(${depth}px) scaleY(.97)`, offset: down / (down + hold + up), easing: "ease-out" },
    { transform: `translateY(${depth}px) scaleY(.97)`, offset: (down + hold) / (down + hold + up) },
    { transform: `translateY(${back}px)` }], { duration: down + hold + up, easing: ease, fill: "forwards" }).finished);   // 번쩍 들 때 '뾰잉'
  await nod(450, 200, 130, 6, 0);                       // 꾸벅… 번쩍!
  await wait(650);
  if (!isCurrent(run)) return;
  await nod(650, 350, 220, 9, 1);                       // 더 깊이 꾸벅… 겨우 들어 올림
  await wait(450);
  if (!isCurrent(run)) return;
  await nod(900, 300, 1, 11, 11);                       // 이번엔 못 들어요
  if (!isCurrent(run)) return;
  profWork.style.animation = "none";
  hide(profWork, 800); hide(profChair, 800);           // 일하는 모습 → 잠든 모습으로 서서히 바뀜
  profSleep.style.opacity = 0; profChairSide.style.opacity = 0;
  profSleep.style.display = ""; profChairSide.style.display = "";
  show(profSleep, 800); await show(profChairSide, 800);
  hide(clock, 800);
  (async () => {
    const sizes = [26, 34, 42];                         // 머리 가까이는 작게, 멀어질수록 크게
    for (let i = 0; isCurrent(run); i++) {
      const z = html(`<div class="zzz" style="left:${1000 + (i % 3) * 30}px;top:${214 - (i % 3) * 34}px;font-size:${sizes[i % 3]}px">Z</div>`);
      el.appendChild(z);
      z.classList.add("go");
      if (i % 6 === 0) SFX.play("snore", { volume: 0.6 });      // Z 여섯 개마다 한 번 쿠울-
      setTimeout(() => z.remove(), 2500);
      await wait(i % 3 === 2 ? 1400 : 500);
    }
  })();
  await wait(2200);

  // ---- ③④⑤에서 쓰는 도구 (시안 handoff/door_gif.py 그대로 옮김) ----
  const until = (t) => wait(Math.max(0, t - performance.now()));   // 정해 둔 시각까지 기다리기
  const DOOR = { L: { cx: 104, foot: 524 }, R: { cx: 830, foot: 524 } };   // 문 앞 발 위치
  const H_NEAR = 336, H_DOOR = 262, H_IN = 224, IN_FOOT = 465;   // 복도 앞·문 앞·교실 안 키, 교실 바닥 발 y
  const hOf = (y) => H_DOOR + (H_NEAR - H_DOOR) * (y - DOOR.R.foot) / (800 - DOOR.R.foot);   // 안쪽일수록 작게
  for (const d of [doorL, doorR]) d.style.transition = "transform .6s ease-in-out, filter .6s ease-in-out";
  const openDoor = (d) => { SFX.play("door-open"); d.classList.add("open"); d.style.filter = "brightness(.75)"; };
  const closeDoor = (d) => { SFX.play("door-close"); d.classList.remove("open"); d.style.filter = ""; };
  const shake = (d) => d.animate(Array.from({ length: 13 }, (_, k) =>
    ({ transform: `translateX(${Math.sin((k / 12) * Math.PI * 6) * 3 * (1 - k / 12)}px)` })), { duration: 600 });
  // 인물 머리 위 말풍선 (ms 동안 보였다 사라져요)
  // 동료 교수의 화면 확대 창: AI에게 업무 맡기기 → 답 받기 → 할 일 체크 → 업무 끝
  async function rivalAI() {
    const zoom = html(`<div class="ai-zoom-wrap">
      <svg class="ai-zoom-call" width="1456" height="816"><circle cx="271" cy="292" r="36"/>
        <line x1="297" y1="267" x2="372" y2="44"/><line x1="303" y1="306" x2="372" y2="318"/></svg>
      <div class="ai-zoom">
        <div class="az-head"><b><span class="az-spark">✦</span> AI 도우미 <em class="az-pro">PRO</em></b><span>유료 프로 모델</span></div>
        <div class="az-chat">
          <div class="az-file">📎 채점기준표.pdf</div>
          <div class="az-msg me"></div>
          <div class="az-tag q">구체적인 질문 + 자료 첨부</div>
          <div class="az-msg ai"><span class="az-dots"><i></i><i></i><i></i></span></div>
        </div>
        <div class="az-todo"><p class="az-t">오늘 할 일</p>
          <p><i></i><s>과제 32건 채점 (AI)</s></p>
          <p><i></i><s>애매한 답안 3건 직접 확인</s> <span class="az-tag v">결과 검증</span></p>
          <p><i></i><s>강의자료·메일 초안 검토</s> <span class="az-tag v">결과 검증</span></p>
          <div class="az-done">✓ 오늘 업무 끝!</div></div>
      </div></div>`);
    el.appendChild(zoom);
    const me = zoom.querySelector(".az-msg.me"), ai = zoom.querySelector(".az-msg.ai");
    const typeInto = async (node, text, ms, sfx) => {
      for (let i = 1; i <= text.length; i++) {
        if (!isCurrent(run)) return;
        node.textContent = text.slice(0, i);
        if (sfx && text[i - 1] !== " ") SFX.play(sfx, { volume: 0.25, gap: 70 });
        await wait(ms);
      }
    };
    SFX.play("bubble-pop", { volume: 0.6 });
    zoom.classList.add("on");
    await wait(450);
    zoom.querySelector(".az-file").classList.add("on");   // 자료부터 첨부
    SFX.play("mouse-click", { volume: 0.4 });
    await wait(300);
    me.classList.add("on");
    await typeInto(me, "3주차 과제 32건을 첨부한 채점 기준표대로 채점하고, 항목별 점수 근거를 적어 줘. 판단이 애매한 답안은 따로 표시해 줘.", 22, "key-type");
    if (!isCurrent(run)) return;
    zoom.querySelector(".az-tag.q").classList.add("on");   // '좋은 질문' 표시
    await wait(450);
    ai.classList.add("on");                            // AI가 '…' 생각 중
    await wait(650);
    if (!isCurrent(run)) return;
    SFX.play("msg-ping", { volume: 0.45 });
    await typeInto(ai, "채점을 마쳤어요. 항목별 근거를 정리했고, 판단이 애매한 답안 3건은 표시해 두었어요.", 16);
    if (!isCurrent(run)) return;
    await wait(300);
    zoom.classList.add("todo");                        // 채팅이 위로 밀리고 할 일 목록이 나타나요
    await wait(450);
    for (const li of zoom.querySelectorAll(".az-todo p i")) {
      if (!isCurrent(run)) return;
      li.parentElement.classList.add("ok");
      SFX.play("count-tick", { volume: 0.5 });
      await wait(420);
    }
    zoom.querySelector(".az-done").classList.add("on");
    SFX.play("judge-pick", { volume: 0.5 });
    await wait(300);
    rvTyping = false;                                  // 다 끝났으니 타자를 멈춰요
    rivalScreen.classList.add("idle");
    await wait(1500);
    if (!isCurrent(run)) return;
    zoom.classList.remove("on");                       // 확대 창 닫힘
    await wait(500);
    zoom.remove();
    // 몸을 돌려 옆모습 의자에 앉아 커피 한 잔 (뒷모습·뒷모습 의자 → 옆모습·옆모습 의자)
    if (!isCurrent(run)) return;
    hide(rivalSeat, 500); hide(rivalChair, 500);
    show(rivalChairSide, 500); await show(rivalRelax, 500);
    rivalRelax.classList.add("sip", "happy");          // 김이 모락모락 + 음표·반짝이·흥 선 + 통통 튀기
    await wait(5200);
    if (!isCurrent(run)) return;
    // 커피를 내려놓고 여유롭게 미소
    rivalRelax.classList.remove("sip");
    hide(rivalRelax.querySelector(".rr-coffee"), 600); show(rivalRelax.querySelector(".rr-smile"), 600);
    await wait(3800);
    if (!isCurrent(run)) return;
    // 일어나서 왼쪽 문으로 나가 → 복도 안쪽(학생들보다 살짝 뒤)에서 잠깐 멈춤 → 음표를 띄우며 통통 걸어서 화면 왼쪽으로 퇴근
    const out = new Walker(el, "rival", { height: H_IN, footY: IN_FOOT, x: 0, ms: 65, z: 4, glide: 1.75, sound: "step", soundVol: 0.4 });
    out.place(252, IN_FOOT, H_IN);
    out.face("left");
    out.el.style.opacity = 0;
    hide(rivalRelax, 450); await show(out.el, 450);     // 앉은 모습 → 선 모습
    if (!isCurrent(run)) return;
    openDoor(doorL);
    await out.walkPath(DOOR.L.cx + 6, IN_FOOT, H_IN);
    if (!isCurrent(run)) return;
    await out.walkPath(DOOR.L.cx + 6, DOOR.L.foot, H_DOOR);
    if (!isCurrent(run)) return;
    out.el.style.zIndex = 8;                           // 이제 복도(벽 앞). 학생들과 같은 층 → 발 위치로 앞뒤가 정해져요
    out.el.classList.add("happy-walk");                // 걸을 때 통통
    // 음표·반짝이가 동료 교수를 따라다녀요
    const fx = html(`<div class="walk-fx"><span class="rr-note n1">♪</span><span class="rr-note n2">♫</span><span class="rr-note n3">♪</span>
      <svg class="rr-star s1" width="22" height="22" viewBox="-11 -11 22 22"><path d="M0-10 L2.6-2.6 L10 0 L2.6 2.6 L0 10 L-2.6 2.6 L-10 0 L-2.6-2.6Z"/></svg>
      <svg class="rr-star s3" width="18" height="18" viewBox="-11 -11 22 22"><path d="M0-10 L2.6-2.6 L10 0 L2.6 2.6 L0 10 L-2.6 2.6 L-10 0 L-2.6-2.6Z"/></svg></div>`);
    el.appendChild(fx);
    const follow = () => {
      if (!fx.isConnected || !out.el.isConnected) return fx.remove();
      fx.style.left = (out.x + out.width / 2) + "px";
      fx.style.top = (parseFloat(out.el.style.top)) + "px";
      requestAnimationFrame(follow);
    };
    requestAnimationFrame(follow);
    const BACK_Y = 712;                                // 복도를 지나는 학생들(발 800)보다 살짝 뒤
    await out.walkPath(250, BACK_Y, hOf(BACK_Y));
    if (!isCurrent(run)) return;
    closeDoor(doorL);
    out.face("right");                                 // 잠깐 멈춰 학생들 쪽을 바라보고
    await wait(1300);
    if (!isCurrent(run)) return;
    await out.walkPath(-260, BACK_Y, hOf(BACK_Y));     // 즐겁게 퇴근
    fx.remove();
    out.remove();
  }

  const say = (w, text, ms) => {
    const b = html(`<div class="say-bub"></div>`);
    b.textContent = text;
    el.appendChild(b);
    b.style.left = Math.min(w.cx - 40, 1446 - b.offsetWidth) + "px";
    b.style.top = w.footY - w.height - 70 + "px";
    SFX.play("bubble-pop");
    b.animate([{ opacity: 0, transform: "rotate(-2deg) scale(1)" }, { opacity: 1, transform: "rotate(-2deg) scale(1.15)", offset: 0.6 },
      { opacity: 1, transform: "rotate(-2deg) scale(1)" }], { duration: 250 });
    setTimeout(() => {
      b.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: "forwards" });
      setTimeout(() => b.remove(), 220);
    }, ms);
  };

  // ③ 옆 연구실 교수: 복도 앞으로 걸어와 → 왼쪽 문으로 (멀어지며 작아짐) → 문 열고 들어가 자리에 앉음
  // 다리 속도는 그대로(ms 65), 한 걸음에 1.75배 미끄러지듯 이동(glide) → 걷는 시간이 짧아져요
  // 처음 키는 학생들보다 1.3배 크게 → 문까지 걸으며 자연스럽게 작아짐
  const H_RIVAL = H_NEAR * 1.3;
  const rival = new Walker(el, "rival", { height: H_RIVAL, footY: 800, x: 1460, ms: 65, z: 8, glide: 1.75, sound: "step", soundVol: 0.5 });
  rival.place(1620, 800, H_RIVAL);
  await rival.walkPath(300, 800, H_RIVAL);
  if (!isCurrent(run)) return;
  openDoor(doorL);                                     // 문 쪽으로 돌아설 때 문이 열려요
  await rival.walkPath(DOOR.L.cx + 6, DOOR.L.foot, H_DOOR);
  if (!isCurrent(run)) return;
  rival.el.style.zIndex = 4;                           // 이제 벽 뒤(교실 안)
  // 문 안으로 곧장 들어가 교실 바닥 높이에 먼저 선 다음 옆으로 걸어요 (발이 벽에 가려지지 않게)
  const toSeat = rival.walkPath(DOOR.L.cx + 6, IN_FOOT, H_IN).then(() => isCurrent(run) && rival.walkPath(330, IN_FOOT, H_IN));
  await wait(450);
  if (!isCurrent(run)) return;
  closeDoor(doorL);
  await toSeat;
  if (!isCurrent(run)) return;
  rival.face("right");
  await wait(800);
  hide(rival.el, 600);                                 // 서 있는 모습 → 앉은 모습
  show(rivalScreen, 500);                              // 앉으면서 모니터가 켜져요
  await show(rivalSeat, 600);
  rival.remove();
  let rvTyping = true;                                 // 업무를 다 끝내면 false → 타자를 멈춰요
  {                                                    // 앉은 뒤부터 일정한 속도로 타자 (가끔 쉼)
    const rvL = rivalSeat.querySelector(".rv-l"), rvR = rivalSeat.querySelector(".rv-r");
    const RB = "LRLR-LRRL-LRLRL--RLRL-";
    const t0 = performance.now();
    let rLast = -1;
    const rtype = (t) => {
      if (!isCurrent(run)) return;
      if (!rvTyping) { rvL.style.transform = rvR.style.transform = ""; return; }
      const b = (t - t0) / 120, i = Math.floor(b), f = b - i, who = RB[i % RB.length];
      const p = (h) => (who === h ? Math.sin(Math.PI * f) ** 2 : 0);
      if (i !== rLast) { rLast = i; if (who !== "-") SFX.play("type-tap", { volume: 0.15, gap: 60 }); }   // 옆방 타자 (작게)
      rvL.style.transform = `translateY(${p("L") * 3}px) rotate(${p("L") * 5}deg)`;     // 손이 아래로 톡
      rvR.style.transform = `translateY(${p("R") * 3}px) rotate(${-p("R") * 5}deg)`;
      requestAnimationFrame(rtype);
    };
    requestAnimationFrame(rtype);
  }
  rivalAI();                                           // AI로 일을 맡기고 금방 끝내는 모습 (학생들이 오는 동안 뒤에서 함께 진행)
  await wait(1600);
  if (!isCurrent(run)) return;

  // ④ 학생 5명: 차례로 걸어와 오른쪽 문 앞에 모임 → 한 명이 똑똑 → 문이 열리면 차례로 들어감
  // 앞뒤 겹침: 발이 화면 아래쪽(앞)에 있는 사람이 늘 위에 그려지도록, 매 순간 걷는 사람들의 순서를 다시 정해요
  const footOf = (w) => parseFloat(w.style.top) + parseFloat(w.style.height);
  const sortWalkers = () => {
    if (!isCurrent(run)) return;
    const ws = [...el.querySelectorAll(".walker")];
    const sorted = [...ws].sort((a, b) => footOf(a) - footOf(b));
    // 문으로 들어가는 중인 학생들끼리는 들어간 순서대로(먼저 들어간 학생이 늘 뒤) 그려요.
    // 문 앞에서 발 위치가 거의 같아져 앞뒤가 번갈아 바뀌며 깜빡이지 않게
    const slots = [], movers = [];
    sorted.forEach((w, i) => { if (w.dataset.enter) { slots.push(i); movers.push(w); } });
    movers.sort((a, b) => a.dataset.enter - b.dataset.enter);
    slots.forEach((s, k) => (sorted[s] = movers[k]));
    if (sorted.some((w, i) => w !== ws[i])) sorted.forEach((w) => el.appendChild(w));
    requestAnimationFrame(sortWalkers);
  };
  requestAnimationFrame(sortWalkers);
  const T4 = performance.now();
  const GATHER = [[826, 530], [722, 572], [930, 566], [788, 618], [880, 640]];   // 0번이 노크하는 학생
  const INSIDE = [[1400, 466], [1334, 461], [1268, 467], [1205, 460], [1142, 466]];
  let lastAtDoor;
  const kids = five.map((n) => new Walker(el, "s" + n, { height: H_NEAR, footY: 800, x: -600, z: 8, sound: "step-kid", soundVol: 0.4 }));
  const gathered = kids.map(async (k, i) => {
    k.place(-140 - i * 40, 800, H_NEAR);
    await until(T4 + i * 420);
    const [gx, gy] = GATHER[i];
    await k.walkPath(gx - 150 - i * 10, 800, H_NEAR);
    await k.walkPath(gx, gy, hOf(gy));
  });
  await gathered[0];                                   // 0번이 먼저 도착해서 똑똑
  if (!isCurrent(run)) return;
  const tKnock = performance.now() + 300;
  for (const dt of [0, 1900]) {
    await until(tKnock + dt);
    if (!isCurrent(run)) return;
    SFX.play("knock");
    shake(doorR);
    say(kids[0], "똑똑", 1300);
  }
  await Promise.all(gathered);
  if (!isCurrent(run)) return;
  await until(Math.max(tKnock + 4000, performance.now() + 800));
  if (!isCurrent(run)) return;
  const tOpenR = performance.now();
  openDoor(doorR);
  const entered = kids.map(async (k, i) => {         // 살짝 간격을 두고 차례로
    await until(tOpenR + 600 + i * 420);
    if (!isCurrent(run)) return;
    k.el.dataset.enter = i;
    await k.walkPath(DOOR.R.cx + (i % 2 ? -6 : 6), DOOR.R.foot, H_DOOR);
    if (i === kids.length - 1) lastAtDoor = performance.now();
    k.el.style.zIndex = 4;
    const [ix, iy] = INSIDE[i];
    // 문 안으로 곧장 들어가 교실 바닥 높이에 먼저 선 다음 옆으로 걸어요 (발이 벽에 가려지지 않게)
    await k.walkPath(DOOR.R.cx + (i % 2 ? -6 : 6), iy, H_IN + (i % 2 ? -6 : 0));
    delete k.el.dataset.enter;                         // 교실 바닥에 섰으면 다시 발 위치로 앞뒤를 정해요
    if (!isCurrent(run)) return;
    await k.walkPath(ix, iy, H_IN + (i % 2 ? -6 : 0));
  });
  // 마지막 학생이 문을 지나면 문이 닫히고, 복도에는 다른 학생들이 지나가요
  (async () => {
    while (!lastAtDoor && isCurrent(run)) await wait(50);
    if (!isCurrent(run)) return;
    const tLast = lastAtDoor;
    setTimeout(() => isCurrent(run) && closeDoor(doorR), 700);
    [["R", -400, 800], ["L", 1800, 772], ["R", 4200, 790], ["L", 6400, 800]].forEach(async ([d, dt, y], j) => {
      await until(tLast + dt);
      if (!isCurrent(run)) return;
      const w = new Walker(el, "s" + passNums[j], { height: hOf(y), footY: y, x: -600, z: 8, sound: "step-kid", soundVol: 0.35 });
      w.place(d === "R" ? -200 : 1660, y, hOf(y));
      await w.walkPath(d === "R" ? 1660 : -200, y);
      w.remove();
    });
  })();
  await Promise.all(entered);
  if (!isCurrent(run)) return;

  // ⑤ 모두 들어오면: 잠든 교수를 바라보며(왼쪽) 땀방울, 곤란한 말
  const T_ALL = performance.now() + 300;
  await until(T_ALL);
  kids.forEach((k) => k.face("left"));
  const DROP = '<svg width="16" height="22" viewBox="0 0 16 22"><path d="M8 1 C11 8 15 11 15 15 A7 7 0 0 1 1 15 C1 11 5 8 8 1Z" fill="#bfe6f5" stroke="#2b2925" stroke-width="1.8"/></svg>';
  const sweat = kids.map(() => [0, 1].map(() => { const d = html(`<div class="sweat">${DROP}</div>`); el.appendChild(d); return d; }));
  const cl = (v) => Math.max(0, Math.min(1, v));
  const sweatSnd = [];
  const fidget = (t) => {                              // 제자리에서 살짝 들썩 + 땀방울(물방울만)
    if (!isCurrent(run)) return;
    kids.forEach((k, i) => {
      const t0 = T_ALL + i * 350;
      if (t < t0) return;
      if (!sweatSnd[i]) { sweatSnd[i] = true; SFX.play("sweat", { volume: 0.7 }); }   // 땀방울 처음 날 때 '똑'
      const j = Math.sin((t - t0) / 160 + i) * 1.6;
      k.el.style.top = k.footY - k.height + Math.abs(j) + "px";
      sweat[i].forEach((d, m) => {
        const ph = ((t - t0 + m * 750) % 1500) / 1500;
        d.style.left = k.cx + k.width * 0.16 + m * 9 + "px";
        d.style.top = k.footY - k.height + k.height * 0.13 + ph * 22 + "px";
        d.style.opacity = ph < 0.15 ? ph / 0.15 : 1 - (ph - 0.15) / 0.85;
      });
    });
    requestAnimationFrame(fidget);
  };
  requestAnimationFrame(fidget);
  for (const [who, text, t0, t1] of [[0, "교수님…? 일어나세요!", 600, 2700], [2, "수업 시간인데요…", 3000, 5000], [4, "어, 어떡하지…", 5300, 7400]]) {
    await until(T_ALL + t0);
    if (!isCurrent(run)) return;
    say(kids[who], text, t1 - t0);
  }
  // ⑥ 곤란한 말이 끝나고 복도에 다른 학생들이 오가는 동안 3초에 걸쳐 어두워진 뒤 다음 장면으로
  await until(T_ALL + 7400);
  if (!isCurrent(run)) return;
  await fadeToBlack(3000);
  if (!isCurrent(run)) return;
  goToScene(11);
}

/* =========================================================
   Scene11 시간빈곤 설명 (docs/05 화면 1~7, 문장 그대로)
   ========================================================= */
const person = (hi) => `<svg viewBox="0 0 54 72"><circle class="p" ${hi ? "data-hi" : ""} cx="27" cy="16" r="12"/><path class="p" ${hi ? "data-hi" : ""} d="M8 70 C8 44 14 32 27 32 C40 32 46 44 46 70 Z"/></svg>`;
const people = (total, hi) => `<div class="people">${Array.from({ length: total }, (_, i) => person(i < hi)).join("")}</div>`;
const hbar = (label, value, unit, max, hi) =>
  `<div class="hbar"><div class="lab"><span>${label}</span><b>${value}${unit}</b></div>
   <div class="track"><div class="fill ${hi ? "hi" : ""}" data-w="${(value / max) * 100}"></div></div></div>`;
const cite = (t) => `<span class="cite">[${t}]</span>`;

const EXPLAIN = [
  { // 화면 1
    title: "시간빈곤이란",
    text: [
      `<p>하루 24시간은 세 가지로 나뉩니다.</p>`,
      `<p>자고 씻고 먹는 <b>필수시간</b>. 일·집안일·통근 같은 <b>의무시간</b>. 그리고 내가 고를 수 있는 <b>재량시간</b>.</p>`,
      `<p>재량시간이 보통 사람의 60%에도 못 미치거나, 하루 7시간도 자지 못한다면. 우리는 그것을 <b>시간빈곤</b>이라고 부릅니다.</p>${cite("한국노동연구원 패널브리프 제35호, 2026")}`,
    ],
    vis: [
      ``,
      `<div class="chip-row"><div class="chip"><b>필수시간</b>자고 씻고 먹는 시간</div>
        <div class="chip"><b>의무시간</b>일·집안일·통근</div>
        <div class="chip"><b>재량시간</b>내가 고를 수 있는 시간</div></div>`,
      `<div class="chip hi" style="margin-top:22px"><b>시간빈곤</b>재량시간 &lt; 보통 사람의 60%<br>또는 수면 &lt; 하루 7시간</div>`,
    ],
  },
  { // 화면 2
    title: "우리는 이미 덜 자고 있다",
    text: [
      `<p>2024년, 한국인의 평균 수면시간이 1999년 조사를 시작한 뒤 처음으로 줄었습니다.</p>${cite("통계청, 2024년 생활시간조사")}`,
      `<p>2025년 봄, 한국 대학생 4명 중 3명은 시험기간에 7시간을 못 잤습니다.</p>${cite("이후희, 2026 · 대학생 250명")}`,
      `<p style="font-size:32px;font-weight:800">당신은 어젯밤 몇 시간 잤나요?</p>`,
    ],
    vis: [
      `<img src="${A}chars/prof/sleeping.webp" style="height:300px;display:block;margin:0 auto 30px" alt="">`,
      `<div class="chart-title">시험기간에 7시간을 못 잔 대학생</div>${people(4, 3).replace('class="people"', 'class="people" style="gap:28px"')}
       <p style="font-size:20px;margin-top:10px"><b style="color:var(--red)">4명 중 3명</b></p>`,
      ``,
    ],
  },
  { // 화면 3
    title: "AI는 시간을 벌어 준다.<br>모두에게 똑같이는 아니다",
    small: true,
    text: [
      `<p>AI를 일에 쓰는 사람은 1년 사이 51.8%에서 66.5%로 늘었습니다.</p>`,
      `<p>무료 AI를 쓰는 사람은 업무시간을 8.3% 아꼈고, 돈을 내고 쓰는 사람은 11.4%를 아꼈습니다.</p>${cite("한국은행, 2026 · 근로자 조사")}`,
      `<p>AI를 매주 쓰는 사람은 일주일에 5.9시간을 아꼈습니다. 한 달에 한 번 쓰는 사람의 두 배입니다.</p>${cite("Gallup·Walton 재단, 2025 · 미국 교사")}`,
    ],
    vis: [
      `<div class="chart-title">AI를 일에 쓰는 사람</div>${hbar("1년 전", 51.8, "%", 100)}${hbar("지금", 66.5, "%", 100, true)}`,
      `<div class="chart-title" style="margin-top:18px">아낀 업무시간</div>${hbar("무료 AI", 8.3, "%", 12)}${hbar("유료 AI", 11.4, "%", 12, true)}`,
      `<div class="chart-title" style="margin-top:18px">일주일에 아낀 시간</div>${hbar("한 달에 한 번 쓰는 사람", 2.9, "시간", 6.5)}${hbar("매주 쓰는 사람", 5.9, "시간", 6.5, true)}`,
    ],
  },
  { // 화면 4
    title: "아낀 시간은 어디로 갔을까",
    text: [
      `<p>AI로 아낀 시간의 63.1%는 다시 일에 쓰였습니다.</p>${cite("한국은행, 2026")}`,
      `<p>AI 도구를 들인 회사에서, 직원들은 더 빨리 일했고, 더 많은 일을 맡았고, 아무도 시키지 않았는데 더 오래 일했습니다.</p>${cite("Harvard Business Review, 2026 · 미국 기업 8개월 관찰")}`,
      `<p>AI로 생산성이 가장 많이 오른 사람들의 88%는 번아웃을 겪고 있었습니다.</p>${cite("Upwork, 2025")}`,
    ],
    vis: [
      `<div style="display:flex;align-items:center;gap:26px">
        <svg width="230" height="230" viewBox="0 0 230 230"><circle cx="115" cy="115" r="90" fill="none" stroke="#d6d0c3" stroke-width="34"/>
          <circle class="donut" cx="115" cy="115" r="90" fill="none" stroke="#d8322a" stroke-width="34" stroke-linecap="butt"
            stroke-dasharray="565.5" stroke-dashoffset="565.5" data-to="${565.5 * (1 - 0.631)}" transform="rotate(-90 115 115)"
            style="transition:stroke-dashoffset 1.6s cubic-bezier(.2,.7,.3,1)"/>
          <text x="115" y="125" text-anchor="middle" font-size="36" font-weight="800" fill="#2b2925">63.1%</text></svg>
        <p style="font-size:22px;line-height:1.5">아낀 시간 중<br><b style="color:var(--red)">다시 일에 쓰인 시간</b></p></div>`,
      `<img src="${A}chars/prof/working_back.webp" style="height:190px;display:block;margin:18px 0 10px 60px" alt="">`,
      `<div class="chart-title">생산성이 가장 많이 오른 사람 중 번아웃을 겪는 사람</div>${hbar("", 88, "%", 100, true)}`,
    ],
  },
  { // 화면 5
    title: "가장 바쁜 사람은 배울 시간조차 없다",
    text: [
      `<p>AI를 1년 넘게 쓰고 교육도 세 번 이상 받은 사람들에게 물었습니다. 24명 중 11명은 밀린 업무 때문에 AI를 공부할 시간을 낼 수 없다고 답했습니다.</p>`,
      `<p class="quote">"AI를 공부하고 할 이럴 시간이 없어요."</p>${cite("이다겸·이영준, 2026 · 초등교사 면담")}`,
    ],
    vis: [
      `<div class="chart-title">AI를 공부할 시간을 낼 수 없다고 답한 사람</div>
       <div style="width:470px">${people(24, 11)}</div>
       <p style="font-size:22px;margin-top:14px"><b style="color:var(--red)">24명 중 11명</b></p>`,
      ``,
    ],
  },
  { // 화면 6
    title: "닫힌 순환",
    text: [
      `<p>시간이 없다 → 배울 수 없다 → 하던 방식대로 계속 일한다 → 시간은 더 없어진다</p>`,
      `<p>한 연구는 이 순환이 개인의 의지 부족이 아니라, 일하는 환경과 제도가 만든 구조라고 말합니다.</p>${cite("진윤주, 2026 · 외국인 숙련 근로자 연구")}`,
    ],
    vis: [
      `<svg width="560" height="560" viewBox="0 0 560 560" style="overflow:visible">
        <defs><marker id="arrowhead" viewBox="0 0 10 10" refX="2" refY="5" markerUnits="userSpaceOnUse" markerWidth="22" markerHeight="22" orient="auto">
          <path d="M0 0 L10 5 L0 10 Z" fill="#d8322a"/></marker></defs>
        <g class="cycle-arrows" fill="none" stroke="#d8322a" stroke-width="5" stroke-linecap="round" marker-end="url(#arrowhead)">
          <path d="M374 108 A200 200 0 0 1 453 185" pathLength="1"/>
          <path d="M470 347 A200 200 0 0 1 409 438" pathLength="1"/>
          <path d="M186 462 A200 200 0 0 1 107 385" pathLength="1"/>
          <path d="M90 223 A200 200 0 0 1 151 132" pathLength="1"/>
        </g>
        <g font-size="22" font-weight="700" fill="#2b2925" text-anchor="middle">
          ${[[280, 80, "시간이 없다"], [470, 285, "배울 수 없다"], [280, 490, "하던 방식대로 계속 일한다"], [90, 285, "시간은 더 없어진다"]]
            .map(([x, y, t]) => `<g><rect x="${x - 112}" y="${y - 30}" width="224" height="56" rx="22" fill="#fbf8f0" stroke="#2b2925" stroke-width="3"/>
              <text x="${x}" y="${y + 6}" font-size="${t.length > 9 ? 18 : 22}">${t}</text></g>`).join("")}
        </g>
      </svg>`,
      ``,
    ],
  },
];

async function scene11(el, run) {
  await preload([A + "chars/prof/sleeping.webp", A + "chars/prof/working_back.webp"]);
  await fadeFromBlack(800);

  for (let k = 0; k < EXPLAIN.length; k++) {
    const sc = EXPLAIN[k];
    const scr = html(`<div class="ex-screen">
        <div class="ex-text"><h2 ${sc.small ? 'style="font-size:34px"' : ""}>${sc.title}</h2></div>
        <div class="ex-vis"></div>
        <div class="ex-page">${k + 1} / 7</div>
      </div>`);
    const tCol = $(".ex-text", scr), vCol = $(".ex-vis", scr);
    const pairs = sc.text.map((t, i) => {
      const a = html(`<div class="step">${t}</div>`);
      const b = html(`<div class="step">${sc.vis[i] || ""}</div>`);
      if (sc.small) a.querySelector("p").style.fontSize = "23px";
      tCol.appendChild(a); vCol.appendChild(b);
      return [a, b];
    });
    el.appendChild(scr);
    await wait(30);
    scr.classList.add("on");
    await wait(700);

    // 문장을 하나씩 (클릭하면 남은 문장을 한꺼번에)
    let skip = false;
    const skipper = () => (skip = true);
    stage.addEventListener("click", skipper);
    for (const [a, b] of pairs) {
      a.classList.add("on"); b.classList.add("on");
      animateStep(b);
      if (!skip) await wait(2200);
      if (!isCurrent(run)) return;
    }
    stage.removeEventListener("click", skipper);
    await waitClick(300);
    if (!isCurrent(run)) return;
    scr.classList.remove("on");
    await wait(700);
    scr.remove();
  }

  // 화면 7: A엔딩으로 넘어가는 문장 (검은 화면)
  const last = html(`<div class="ex-screen ex-dark"><div class="ex-text">
      <div class="step"><p>당신은 게으르지 않았습니다. 밤을 새워 일했습니다.</p></div>
      <div class="step"><p>다만 배울 시간이 없었을 뿐입니다. 면담에서 당신이 평가했던 학생들처럼.</p></div>
      <div class="step" style="margin-top:50px"><p style="font-weight:800">시간빈곤은 혼자 더 노력해서 벗어날 수 있는 문제가 아닙니다.</p></div>
    </div><div class="ex-page">7 / 7</div></div>`);
  el.appendChild(last);
  await wait(30);
  last.classList.add("on");
  await wait(900);
  for (const s of last.querySelectorAll(".step")) { s.classList.add("on"); await wait(2600); }
  await waitClick(300);
  if (!isCurrent(run)) return;
  await fadeToBlack(1500);
  goToScene(12);
}

// 그래프 모션: 막대 늘이기, 사람 칠하기, 도넛 채우기, 화살표 그리기
function animateStep(box) {
  box.querySelectorAll(".fill").forEach((f) => setTimeout(() => (f.style.width = f.dataset.w + "%"), 100));
  [...box.querySelectorAll(".people svg")].forEach((svg, i) =>
    svg.querySelectorAll(".p[data-hi]").forEach((p) => setTimeout(() => p.classList.add("hi"), 300 + i * 90)));
  box.querySelectorAll(".donut").forEach((d) => setTimeout(() => (d.style.strokeDashoffset = d.dataset.to), 100));
  box.querySelectorAll(".cycle-arrows path").forEach((p, i) => {
    p.style.strokeDasharray = 1; p.style.strokeDashoffset = 1;
    p.style.transition = `stroke-dashoffset .7s ease ${0.3 + i * 0.7}s`;
    setTimeout(() => (p.style.strokeDashoffset = 0), 50);
  });
}

/* =========================================================
   Scene12 A엔딩
   ========================================================= */
async function scene12(el, run) {
  // 영상은 한 번만 재생하고, 끝나면 마지막 장면에서 멈춰 있어요 (반복 재생 안 함)
  const v = html(`<video class="full" src="${A}video/s12.mp4" muted playsinline preload="auto" style="object-fit:cover" aria-label="몇 년 뒤, 과거를 되짚어 보는 교수"></video>`);
  el.appendChild(v);
  await new Promise((r) => { v.oncanplay = r; v.onerror = r; setTimeout(r, 4000); });
  if (!isCurrent(run)) return;
  v.loop = false;
  v.onended = () => { v.pause(); };   // 마지막 장면 그대로
  el.append(
    html(`<div class="end-text">
        <p class="when">몇 년 뒤...</p>
        <h1>다시 한 번<br><span style="white-space:nowrap">과거를 되짚어 보면서...</span></h1>
        <button class="btn" id="restart">처음부터 다시</button>
      </div>`),
    // 교수 왼쪽 말풍선
    html(`<div class="speech tail-top-right end-speech">
        <span class="who">교수</span>그때 나도, 그 학생들도... 게을러서 그랬던 게 아니었구나.
      </div>`)
  );
  SFX.play("ending-chime");
  v.play().catch(() => {});
  await fadeFromBlack(2000);
  await wait(500);
  const [when, h1, btn, speech] = [".when", "h1", ".btn", ".end-speech"].map((s) => $(s, el));
  await show(when, 1000); await wait(900);
  await show(h1, 1400); await wait(1200);
  await show(speech, 900); await wait(2600);
  await show(btn, 800);
  btn.onclick = () => { SFX.play("start-click"); setTimeout(() => (location.href = location.pathname), 250); };
}

/* =========================================================
   시작
   주소 끝에 ?scene=5 처럼 붙이면 그 장면부터 볼 수 있어요 (확인용).
   Scene3은 학생이 필요해서 ?scene=3 이면 1번 학생으로 시작해요.
   ?scene=hint 이면 9명 면담 후 조건을 못 채워 힌트가 나오는 장면부터 볼 수 있어요.
   ========================================================= */
const SCENES = { 0: scene0, 1: scene1, 2: scene2, 3: scene3, 4: scene4, 5: scene5, 6: scene6,
                 7: scene7, 8: scene8, 9: scene9, 10: scene10, 11: scene11, 12: scene12 };

// 모든 파일(js/ending.js 포함)을 다 읽은 뒤에 시작해요
window.addEventListener("DOMContentLoaded", () => {
  const params = new URLSearchParams(location.search);
  // ?scene=hint → 9명을 면담했지만 조건을 못 채운 상태로, 면담 학생 고르기 화면에서 힌트(노크)가 나오는 순간부터
  //   (고활용·검증결핍 학생 9명을 면담한 것으로 쳐요 → 중저활용·검증우세·미사용이 남아 힌트가 나와요)
  if (params.get("scene") === "hint") {
    state.interviewed = [3, 4, 10, 18, 19, 20, 1, 8, 13];
    state.justFinished = 13;                      // 방금 9번째 면담을 마치고 돌아온 것처럼
    curtain.classList.add("closed");
    goToScene(2);
    return;
  }
  const start = params.has("scene") ? Number(params.get("scene")) || 0 : 0;   // 주소에 없으면 타이틀(Scene0)부터
  if (start === 3) { state.current = 1; curtain.classList.add("closed"); }
  if (start >= 4) { fader.style.opacity = 1; }
  goToScene(start);
});
