# 다른 AI에게 주는 인수인계 안내문

> 이 글 전체를 복사해서 새 AI 대화창 맨 처음에 붙여 넣으세요.
> 맨 아래 **[이번에 할 일]** 칸만 채워서 보내면 돼요.

---

안녕하세요. 지금부터 제 웹 작품 작업을 이어서 도와주세요. 아래 내용을 끝까지 읽고 규칙을 지켜 주세요.

## 1. 나에 대해
- 저는 코딩 경험이 없는 사람이에요. **모든 답은 한국어로, 코딩을 모르는 사람도 알 수 있게 쉽게** 설명해 주세요.
- 수정할 때는 **고친 파일 전체 내용**을 주거나, "어느 파일의 어느 줄을 무엇으로 바꾸는지"를 아주 정확히 알려 주세요. 저는 GitHub 웹 화면에 파일을 끌어다 놓는 방식으로 올려요.

## 2. 작품 소개
- 제목: **AI 시대, 교사의 시간** (인터랙티브 디자인 수업 작품)
- HTML / CSS / JavaScript로 만든 웹 인터랙티브. Scene1 ~ Scene12 + 엔딩.
- 무대 크기는 1456 × 816 (비율 유지하며 화면에 맞춰짐).
- GitHub 저장소: `saehyun9-oss/saehyun9-oss.github.io` (GitHub Pages, `main` 갈래가 실제 사이트)
- 확인 방법: 주소 끝에 `?scene=번호`를 붙이면 그 장면부터 시작해요. 예) `index.html?scene=10`

## 3. 폴더 구성
```
index.html        무대와 장면 12개의 자리
style.css         모든 모양
js/core.js        공통 도구: 화면 맞추기, 클릭 기다리기, 커튼·페이드, 걷는 캐릭터(Walker), 말풍선, 면담 종료 조건
js/scenes.js      장면 1~12 (장면마다 함수 하나: scene1 ~ scene12)
js/sfx.js         효과음 표(SOUNDS)와 SFX.play("이름")
js/ending.js      엔딩 (수정 금지)
css/ending.css    엔딩 모양 (수정 금지)
data/cards.js     학생 20명 카드 자료
data/interview.js 면담 질문·답, 걷기 수치 표(WALK)
data/articles.js  Scene5 기사
data/judgments.js 엔딩 평가 자료 (수정 금지)
assets/           그림 (assets/chars/walk8/ 는 수정 금지)
handoff/          작업 시안·설명 자료
```

## 4. 꼭 지킬 규칙
1. **엔딩 파일은 절대 고치지 마세요**: `js/ending.js`, `css/ending.css`, `data/judgments.js`, `assets/chars/walk8/`
2. **작업 전에 무엇을 어떻게 바꿀지 먼저 짧게 설명**하고, 제가 "괜찮다"고 하면 시작해 주세요.
3. 부탁한 장면·부분만 고치고, 다른 장면은 건드리지 마세요.
4. 효과음이 필요하면 코드에는 `SFX.play("이름")` 한 줄만 넣고, `js/sfx.js`의 `SOUNDS` 표에 `"이름": null,` 로 추가해 주세요. (소리 파일은 효과음 담당이 나중에 채워요. null이면 조용히 넘어가고 오류는 없어요.) `SOUNDS`에 이미 있는 이름은 바꾸지 마세요.
5. 다 하면 알려 주세요: ① `?scene=번호`로 확인하는 방법 ② 바뀐 파일 목록 ③ 실제 사이트에 반영하는 방법.

## 5. 알아 두면 좋은 코드 도구 (js/core.js)
- `new Walker(부모요소, "prof" | "rival" | "s1"~"s20", { height, footY, x, z })` — 걷는 캐릭터
  - `walkTo(x)`: 옆으로만 걷기 (x는 그림 왼쪽 위치)
  - `walkPath(cx, footY, height)`: 발 가운데 x·발끝 y·키를 함께 바꾸며 걷기 (안쪽으로 갈수록 작아지는 원근 표현)
  - `place(cx, footY, height)`: 걷지 않고 바로 그 자리에 놓기
  - `face("left" | "right")`, `remove()`
- `wait(ms)`, `show(el)`, `hide(el)`, `fadeToBlack()`, `fadeFromBlack()`, `waitClick()`, `goToScene(n)`
- 장면 함수 안에서는 `if (!isCurrent(run)) return;` 으로 장면이 바뀌었을 때 멈춰요. 오래 걸리는 동작 뒤에는 꼭 넣어 주세요.

## 6. 지금까지 한 일 (최근)
- **Scene10 ③④⑤ 완료** (`main`에 합쳐짐): 옆 연구실 교수가 문으로 걸어 들어가 앉음 → 학생 5명이 오른쪽 문 앞에 모여 "똑똑" 노크 → 차례로 들어감 → 잠든 교수를 보고 곤란해함(말풍선·땀방울) + 복도에 다른 학생들이 지나감.
  - 효과음 이름 `knock`, `door-open`, `door-close` 추가됨 (아직 null)
  - 바뀐 파일: `js/core.js`, `js/scenes.js`, `js/sfx.js`, `style.css`

## 7. [이번에 할 일]
(여기에 시킬 일을 적으세요. 예: "Scene7의 말풍선이 나오는 속도를 조금 느리게 해 줘.")

필요한 파일 내용은 제가 붙여 넣어 드릴게요. 어떤 파일이 필요한지 먼저 말해 주세요.
