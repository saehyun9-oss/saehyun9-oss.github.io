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
  "judge-open":   null,   // 면담 직후 "이 학생은…" 생각 말풍선이 열릴 때
  "judge-option": null,   // 평가 후보 버튼이 하나씩 나타날 때
  "judge-pick":   null,   // 평가 하나를 눌렀을 때
  "photo-place":  null,   // 증명사진이 하나 놓일 때
  "text-in":      null,   // 문장·말풍선이 나타날 때
  "graph-drop":   null,   // 성적 그래프가 위에서 떨어질 때
  "crowd-walk":   null,   // 100명이 걷기 시작할 때 (한 번, 짧게)
  "color-pop":    null,   // 사람이 출발하며 색이 바뀔 때 (많이 불려요, 아주 작은 소리)
  "count-tick":   null,   // 숫자가 1씩 올라갈 때 (많이 불려요, 아주 작은 소리)
  "bar-grow":     null,   // 막대·도넛이 자랄 때
  "page-next":    null,   // 클릭·스크롤로 다음 단계로 넘어갈 때
  // ── Scene10 (문·노크) ──
  "knock":        null,   // 학생이 "똑똑" 문을 두드릴 때 (두 번 불려요)
  "door-open":    null,   // 연구실 문이 열릴 때
  "door-close":   null,   // 연구실 문이 닫힐 때
  // ── 다른 장면용: 효과음 담당이 자유롭게 추가 ──
  // "door-open": "assets/sfx/door_open.mp3",
};
const SFX = {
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
