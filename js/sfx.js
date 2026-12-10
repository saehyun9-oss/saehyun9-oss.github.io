/* =========================================================
   sfx.js — 효과음 (효과음 담당이 채우는 파일)
   ---------------------------------------------------------
   다른 코드는 소리가 필요한 순간에 SFX.play("이름") 한 줄만 불러요.
   - 아래 SOUNDS에 소리 파일이 없으면 아무 일도 일어나지 않아요(오류 없음).
   - 소리 파일은 assets/sfx/ 폴더에 넣고, 아래 표에 경로를 적으면 바로 나와요.
   - 이름(왼쪽)은 바꾸지 마세요. 엔딩 코드(js/ending.js)가 이 이름으로 불러요.
   ========================================================= */
const SOUNDS = {
  // ── 엔딩·평가 고르기에서 이미 부르는 이름 ──
  "judge-open":   "assets/sfx/judge-open.mp3",   // 면담 직후 "이 학생은…" 생각 말풍선이 열릴 때
  "judge-option": "assets/sfx/judge-option.mp3",   // 평가 후보 버튼이 하나씩 나타날 때
  "judge-pick":   "assets/sfx/judge-pick.mp3",   // 평가 하나를 눌렀을 때
  "photo-place":  "assets/sfx/photo-place.mp3",   // 증명사진이 하나 놓일 때
  "text-in":      "assets/sfx/text-in.mp3",   // 문장·말풍선이 나타날 때
  "graph-drop":   "assets/sfx/graph-drop.mp3",   // 성적 그래프가 위에서 떨어질 때
  "crowd-walk":   "assets/sfx/crowd-walk.mp3",   // 100명이 걷기 시작할 때 (한 번, 짧게)
  "color-pop":    "assets/sfx/color-pop.mp3",   // 사람이 출발하며 색이 바뀔 때 (많이 불려요, 아주 작은 소리)
  "count-tick":   "assets/sfx/count-tick.mp3",   // 숫자가 1씩 올라갈 때 (많이 불려요, 아주 작은 소리)
  "bar-grow":     "assets/sfx/bar-grow.mp3",   // 막대·도넛이 자랄 때
  "page-next":    "assets/sfx/page-next.mp3",   // 클릭·스크롤로 다음 단계로 넘어갈 때
  // ── Scene10 (문·노크) ──
  "knock":        "assets/sfx/knock.mp3",   // 학생이 "똑똑" 문을 두드릴 때 (두 번 불려요)
  "door-open":    "assets/sfx/door-open.mp3",   // 연구실 문이 열릴 때
  "door-close":   "assets/sfx/door-close.mp3",   // 연구실 문이 닫힐 때
  // ── Scene0 타이틀 ──
  "intro-whoosh": "assets/sfx/intro-whoosh.mp3",
  "title-brush":  "assets/sfx/title-brush.mp3",
  "start-click":  "assets/sfx/start-click.mp3",
  "classroom-chatter": "assets/sfx/classroom-chatter.mp3",   // 도입부 교실 웅성웅성
  // ── 공통 말풍선 ──
  "bubble-pop":   "assets/sfx/bubble-pop.mp3",
  // ── Scene2 카드 ──
  "slot-spin":    "assets/sfx/slot-spin.mp3",
  "line-draw":    "assets/sfx/line-draw.mp3",
  "stamp":        "assets/sfx/stamp.mp3",
  "card-pick":    "assets/sfx/card-pick.mp3",
  "card-flip":    "assets/sfx/card-flip.mp3",
  "modal-pop":    "assets/sfx/modal-pop.mp3",
  // ── Scene3·4 연구실 ──
  "curtain":      "assets/sfx/curtain.mp3",
  "thought-pop":  "assets/sfx/thought-pop.mp3",
  // ── Scene5 모니터 ──
  "key-type":     "assets/sfx/key-type.mp3",
  "mouse-click":  "assets/sfx/mouse-click.mp3",
  "window-close": "assets/sfx/window-close.mp3",
  "msg-ping":     "assets/sfx/msg-ping.mp3",
  // ── Scene6·8 복도 ──
  "step":         "assets/sfx/step.mp3",            // 어른 발소리 (교수·Scene10 경쟁자)
  "step-kid":     "assets/sfx/step-kid.mp3",        // 학생 발소리 (Scene3·Scene10 학생들)
  // ── Scene7 학과장 ──
  "boss-anger":   "assets/sfx/boss-anger.mp3",      // 학과장이 일어나 화낼 때
  "skip-click":   "assets/sfx/skip-click.mp3",
  // ── Scene10 밤샘 ──
  "clock-tick":   "assets/sfx/clock-tick.mp3",
  "type-tap":     "assets/sfx/type-tap.mp3",
  "aura-fire":    "assets/sfx/aura-fire.mp3",
  "nod-jolt":     "assets/sfx/nod-jolt.mp3",
  "snore":        "assets/sfx/snore.mp3",
  "sweat":        "assets/sfx/sweat.mp3",
  // ── Scene12 ──
  "ending-chime": "assets/sfx/ending-chime.mp3",
};
const SFX = {
  preload() { Object.entries(SOUNDS).forEach(([n, src]) => { if (src && !this._cache[n]) { const a = new Audio(src); a.preload = "auto"; this._cache[n] = a; } }); },
  volume: 0.6,
  muted: false,
  _cache: {},
  _last: {},
  play(name, { volume = 1, gap = 0 } = {}) {
    const src = SOUNDS[name];
    if (!src || this.muted) return;
    const now = performance.now();
    if (gap && now - (this._last[name] || 0) < gap) return;   // 너무 자주 부르면 건너뜀
    this._last[name] = now;
    try {
      const base = this._cache[name] || (this._cache[name] = new Audio(src));
      const a = base.cloneNode();
      a.volume = Math.min(1, this.volume * volume);
      a.play().catch(() => {});
    } catch (e) { /* 소리가 안 나도 작품은 계속 돌아가요 */ }
  },
};

SFX.preload();
