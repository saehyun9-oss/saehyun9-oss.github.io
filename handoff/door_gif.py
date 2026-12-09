"""Scene10 ③④ 시안: 옆 연구실 교수가 문으로 들어가기 + 학생들이 똑똑 노크하고 들어가기 (결정적 프레임 → GIF)."""
import asyncio, sys
from playwright.async_api import async_playwright
from PIL import Image

HTML = r'''<html><head><meta charset="utf-8"><style>
body{margin:0;background:#000}
#st{position:relative;width:1456px;height:816px;overflow:hidden;font-family:"Noto Sans CJK KR",sans-serif}
.full{position:absolute;left:0;top:0;width:1456px;height:816px}
.abs{position:absolute}
.door{transform-origin:0 50%}
.w{position:absolute;background-repeat:no-repeat}
.bub{position:absolute;padding:10px 22px;font-size:26px;font-weight:800;color:#2b2925;background:#fbf8f0;border:3px solid #2b2925;
  border-radius:255px 18px 225px 18px/18px 225px 18px 255px;box-shadow:3px 4px 0 rgba(0,0,0,.25);white-space:nowrap;z-index:12;transform-origin:30% 100%}
.bub:after{content:"";position:absolute;left:34px;bottom:-14px;width:20px;height:20px;background:#fbf8f0;border-right:3px solid #2b2925;border-bottom:3px solid #2b2925;transform:rotate(45deg) skew(8deg,8deg)}
.zzz{position:absolute;font-weight:800;color:#f3e08a;-webkit-text-stroke:1.5px #8c7a2e;text-shadow:0 0 8px rgba(255,255,255,.6);z-index:10}
.cap{position:absolute;left:24px;top:20px;z-index:20;background:#d8322a;color:#fff;font:700 26px sans-serif;padding:6px 16px}
</style></head><body><div id="st">
<div class="full" style="background:linear-gradient(#92cce2,#d6eeec);z-index:1"></div>
<img class="full" src="assets/layers/back_rooms.webp" style="z-index:2">
<img class="abs" src="assets/furniture/desk_left.webp" style="left:188px;top:265px;width:272px;z-index:4">
<img class="abs" src="assets/furniture/desk_right.webp" style="left:903px;top:247px;width:269px;z-index:4">
<img class="abs" src="assets/chars/prof/sleeping.webp" style="left:905px;top:210px;height:252px;z-index:5">
<img class="abs" id="rseat" src="assets/chars/rival/seated_back.webp" style="left:188px;top:220px;height:245px;z-index:5;opacity:0">
<img class="full" src="assets/layers/hallway_wall.webp" style="z-index:6">
<img class="full" src="assets/layers/glass.webp" style="z-index:7">
<img class="abs door" id="dL" src="assets/layers/door_L.webp" style="left:28px;top:176px;z-index:8">
<img class="abs door" id="dR" src="assets/layers/door_R.webp" style="left:754px;top:176px;z-index:8">
<div class="cap" id="cap"></div>
</div><script>
const st = document.getElementById('st');
const STU = [[413,644,30.7],[453,795,27.5],[449,652,21.0],[400,623,32.1],[395,792,50.6],[388,802,44.7],[420,783,40.1],[404,779,35.9],[392,727,37.4],[462,738,23.5],
 [528,816,39.9],[426,734,32.1],[441,753,27.7],[424,750,26.2],[389,754,44.1],[464,768,49.4],[404,786,39.7],[411,808,40.9],[383,752,31.4],[368,790,34.7]];
const CFG = { rival: {sheet:'assets/chars/walk/rival.webp', frames:10, fw:619, fh:960, ppf:20.1, ms:65, dir:'left'} };
STU.forEach(([w,h,p],i)=>CFG['s'+(i+1)]={sheet:`assets/chars/walk/student${String(i+1).padStart(2,'0')}.webp`,frames:6,fw:w,fh:h,ppf:p,ms:88,dir:'right'});

// ---- 계획: 각 인물의 구간 목록 (발 가운데 x, 발 y, 키, z)
const DOOR = { L:{cx:104, foot:524}, R:{cx:830, foot:524} };
const H_NEAR = 336, H_DOOR = 262, H_IN = 224, IN_FOOT = 465;   // 교실 바닥선(약 458~470) 위에 발
function plan(key, t, x, y, h, z) {
  const c = CFG[key];
  const P = { key, c, segs: [], t, x, y, h, z };
  P.walk = (x1, y1, h1, z1 = P.z) => {           // 같은 걸음 속도(키에 맞춰)로 걸어감
    const d = Math.hypot(x1 - P.x, y1 - P.y);
    const sp = (c.ppf * ((P.h + h1) / 2) / c.fh) / c.ms;   // px/ms
    const dur = d / sp;
    P.segs.push({ t0:P.t, t1:P.t+dur, x0:P.x, y0:P.y, x1, y1, h0:P.h, h1, z:z1, walk:true, d });
    Object.assign(P, { t:P.t+dur, x:x1, y:y1, h:h1, z:z1 }); return P;
  };
  P.wait = (ms, face) => { P.segs.push({ t0:P.t, t1:P.t+ms, x0:P.x, y0:P.y, x1:P.x, y1:P.y, h0:P.h, h1:P.h, z:P.z, walk:false, face }); P.t += ms; return P; };
  P.setZ = (z) => { P.z = z; return P; };
  return P;
}
const EV = [];   // 문, 말풍선, 자막
// ③ 옆 연구실 교수
const R = plan('rival', 600, 700, 800, H_NEAR, 9);
R.walk(300, 800, H_NEAR);                    // 복도 앞쪽으로 걸어와
const tDoorL = R.t;
R.walk(DOOR.L.cx + 6, DOOR.L.foot, H_DOOR);  // 문 쪽으로 (멀어지며 작아짐)
const tInL = R.t;
R.setZ(5).walk(330, IN_FOOT, H_IN, 5);      // 문 안으로 들어가 교실 바닥을 따라 자리로
const tSit = R.t;
R.wait(700, 'right');
EV.push({ door:'L', open:tDoorL - 200, close:tInL + 900 });
EV.push({ seat:tSit + 100 });
// ④ 학생 5명
const T4 = tSit + 2200;
const hOf = (y) => H_DOOR + (H_NEAR - H_DOOR) * (y - DOOR.R.foot) / (800 - DOOR.R.foot);   // 문에 가까울수록(위로 갈수록) 작게
const KIDS = [9, 17, 5, 3, 13];
// 문 앞에 모이는 자리 (0번이 노크하는 학생) — 살짝 간격을 둔 무리
const GATHER = [[826, 530], [722, 572], [930, 566], [788, 618], [880, 640]];
const INSIDE = [[1400, 466], [1334, 461], [1268, 467], [1205, 460], [1142, 466]];
const kids = KIDS.map((n, i) => plan('s' + n, T4 + i * 420, -140 - i * 40, 800, H_NEAR, 9));
// 다 같이 복도로 걸어와서, 각자 문 앞 자리로
kids.forEach((k, i) => {
  const [gx, gy] = GATHER[i];
  k.walk(gx - 150 - i * 10, 800, H_NEAR);
  k.walk(gx, gy, hOf(gy));
});
// 0번이 먼저 도착해서 똑똑 (나머지는 그동안 모여듦)
const k0 = kids[0];
const tKnock = k0.t + 300;
EV.push({ bub:'똑똑', who:0, t0:tKnock, t1:tKnock + 1300, shake:'R' });
EV.push({ bub:'똑똑', who:0, t0:tKnock + 1900, t1:tKnock + 3200, shake:'R' });
const tGathered = Math.max(...kids.map(k => k.t));
const tOpenR = Math.max(tKnock + 4000, tGathered + 800);
// 문이 열리면 다 같이, 살짝 간격을 두고 차례로 들어감
const ORDER = [0, 1, 2, 3, 4];
let tLastIn = 0;
ORDER.forEach((i, r) => {
  const k = kids[i];
  k.wait(tOpenR + 600 + r * 420 - k.t, 'right');
  k.walk(DOOR.R.cx + (r % 2 ? -6 : 6), DOOR.R.foot, H_DOOR, 9);
  tLastIn = Math.max(tLastIn, k.t);
  const [ix, iy] = INSIDE[i];
  k.setZ(5).walk(ix, iy, H_IN + (i % 2 ? -6 : 0), 5);
});
EV.push({ door:'R', open:tOpenR, close:tLastIn + 700 });
// 모두 들어오면: 잠든 교수를 바라보고(왼쪽), 땀 삐질, 곤란한 말
const T_ALL = Math.max(...kids.map(k => k.t)) + 300;
const END = T_ALL + 8200;
kids.forEach(k => k.wait(END + 1000 - k.t, 'left'));
EV.push({ bub:'교수님…? 일어나세요!', who:0, t0:T_ALL + 600, t1:T_ALL + 2700 });
EV.push({ bub:'수업 시간인데요…', who:2, t0:T_ALL + 3000, t1:T_ALL + 5000 });
EV.push({ bub:'어, 어떡하지…', who:4, t0:T_ALL + 5300, t1:T_ALL + 7400 });
window.T_ALL = T_ALL;
// 그 뒤에도 복도를 지나가는 다른 학생들
const PASS = [[2, 'R', tLastIn - 400, 800], [11, 'L', tLastIn + 1800, 772], [19, 'R', tLastIn + 4200, 790], [7, 'L', tLastIn + 6400, 800]];
const passers = PASS.map(([n, d, t0, y]) => {
  const h = hOf(y), P = plan('s' + n, t0, d === 'R' ? -200 : 1660, y, h, 9);
  P.walk(d === 'R' ? 1660 : -200, y, h); return P;
});
const PEOPLE = [R, ...kids, ...passers];
window.END = END;
EV.push({ cap:'③ 옆 연구실 교수: 문을 열고 들어가 자리에 앉음', t0:0, t1:T4 - 400 });
EV.push({ cap:'④ 한 명이 똑똑 → 다섯 명이 문 앞에 모인 뒤 다 같이 들어감', t0:T4 - 400, t1:T_ALL });
EV.push({ cap:'⑤ 모두 잠든 교수를 바라보며 곤란해함 · 복도에는 다른 학생들이 지나감', t0:T_ALL, t1:1e9 });

// ---- 요소 만들기
PEOPLE.forEach(P => {
  const e = document.createElement('div'); e.className = 'w';
  e.style.backgroundImage = `url(${P.c.sheet})`; st.appendChild(e); P.el = e;
});
const bubs = EV.filter(e => e.bub).map(e => { const b = document.createElement('div'); b.className = 'bub'; b.textContent = e.bub; st.appendChild(b); e.el = b; return e; });
const DROP = '<svg width="16" height="22" viewBox="0 0 16 22"><path d="M8 1 C11 8 15 11 15 15 A7 7 0 0 1 1 15 C1 11 5 8 8 1Z" fill="#bfe6f5" stroke="#2b2925" stroke-width="1.8"/></svg>';
const sweat = kids.map(() => [0, 1].map(() => { const d = document.createElement('div'); d.style.cssText = 'position:absolute;z-index:11;opacity:0'; d.innerHTML = DROP; st.appendChild(d); return d; }));
const piji = kids.map(() => { const d = document.createElement('div'); d.textContent = '삐질'; d.style.cssText = 'position:absolute;z-index:11;opacity:0;font:800 17px sans-serif;color:#5d8fa8;transform:rotate(12deg)'; st.appendChild(d); return d; });
const zz = [0,1,2,3,4,5].map(() => { const z = document.createElement('div'); z.className = 'zzz'; z.textContent = 'Z'; st.appendChild(z); return z; });
const dL = document.getElementById('dL'), dR = document.getElementById('dR'), rseat = document.getElementById('rseat'), cap = document.getElementById('cap');
const cl = v => Math.max(0, Math.min(1, v)), sm = u => u*u*(3-2*u);

function pose(P, t) {
  let s = P.segs[0];
  if (t < s.t0) return null;
  for (const g of P.segs) { if (t >= g.t0) s = g; }
  const u = s.t1 > s.t0 ? cl((t - s.t0) / (s.t1 - s.t0)) : 1;
  const x = s.x0 + (s.x1 - s.x0) * u, y = s.y0 + (s.y1 - s.y0) * u, h = s.h0 + (s.h1 - s.h0) * u;
  let fr = P.c.frames, dir = P.c.dir;
  if (s.walk && u < 1) {
    const step = P.c.ppf * h / P.c.fh;
    fr = Math.floor(s.d * u / step) % P.c.frames;
    if (Math.abs(s.x1 - s.x0) > 2) dir = s.x1 > s.x0 ? 'right' : 'left';
  } else {
    // 멈춰 있을 때는 마지막으로 걷던 방향 유지
    const idx = P.segs.indexOf(s);
    for (let k = idx; k >= 0; k--) { const g = P.segs[k]; if (g.face) { dir = g.face; break; } if (g.walk && Math.abs(g.x1-g.x0) > 2) { dir = g.x1 > g.x0 ? 'right' : 'left'; break; } }
  }
  return { x, y, h, z: s.z, fr, dir };
}

window.render = (t) => {
  PEOPLE.forEach(P => {
    const p = pose(P, t), e = P.el;
    if (!p) { e.style.display = 'none'; return; }
    e.style.display = '';
    const w = P.c.fw * p.h / P.c.fh;
    Object.assign(e.style, { width: w+'px', height: p.h+'px', left: (p.x - w/2)+'px', top: (p.y - p.h)+'px', zIndex: p.z,
      backgroundSize: `${w*(P.c.frames+1)}px ${p.h}px`, backgroundPosition: `${-p.fr*w}px 0`,
      transform: p.dir === P.c.dir ? '' : 'scaleX(-1)' });
    P.last = p;
  });
  // 옆 교수: 자리에 도착하면 서 있는 모습 → 앉은 모습
  const sv = EV.find(e => e.seat); const a = cl((t - sv.seat) / 600);
  rseat.style.opacity = a; R.el.style.opacity = t > sv.seat ? 1 - a : 1;
  // 문
  for (const e of EV.filter(e => e.door)) {
    const o = sm(cl((t - e.open) / 600)) * (1 - sm(cl((t - e.close) / 600)));
    let shake = 0;
    for (const b of EV.filter(b => b.shake === e.door)) {
      const k = t - b.t0; if (k > 0 && k < 600) shake = Math.sin(k / 600 * Math.PI * 6) * 3 * (1 - k / 600);
    }
    const d = e.door === 'L' ? dL : dR;
    d.style.transform = `translateX(${shake}px) scaleX(${1 - 0.82 * o})`;
    d.style.filter = `brightness(${1 - 0.25 * o})`;
  }
  // 말풍선
  bubs.forEach(b => {
    const p = kids[b.who].last; const a = cl((t - b.t0) / 150) * (1 - cl((t - b.t1) / 200));
    b.el.style.opacity = a;
    const bw = b.el.offsetWidth;
    b.el.style.left = (p ? Math.min(p.x - 40, 1446 - bw) : 0) + 'px'; b.el.style.top = (p ? p.y - p.h - 70 : 0) + 'px';
    const pop = a > 0 && t - b.t0 < 250 ? 1 + 0.15 * Math.sin((t - b.t0) / 250 * Math.PI) : 1;
    b.el.style.transform = `rotate(-2deg) scale(${pop})`;
  });
  // 땀 삐질 + 안절부절
  kids.forEach((k, i) => {
    const p = k.last; if (!p) return;
    const t0 = T_ALL + i * 350, on = t >= t0;
    if (on) {                                   // 제자리에서 살짝 들썩
      const j = Math.sin((t - t0) / 160 + i) * 1.6;
      k.el.style.top = (p.y - p.h + Math.abs(j)) + 'px';
    }
    sweat[i].forEach((d, m) => {
      const per = 1500, ph = on ? ((t - t0 + m * 750) % per) / per : -1;
      if (ph < 0) { d.style.opacity = 0; return; }
      const w = k.el.offsetWidth;
      d.style.left = (p.x + w * 0.16 + m * 9) + 'px';
      d.style.top = (p.y - p.h + p.h * 0.13 + ph * 22) + 'px';
      d.style.opacity = ph < .15 ? ph / .15 : 1 - (ph - .15) / .85;
    });
    piji[i].style.opacity = on && i % 2 === 0 ? cl((t - t0 - 300) / 300) : 0;
    piji[i].style.left = (p.x + k.el.offsetWidth * 0.2) + 'px'; piji[i].style.top = (p.y - p.h - 6) + 'px';
  });
  // 잠든 교수 Z
  zz.forEach((z, i) => {
    const per = 2400, ph = ((t + i * 800) % per) / per;
    const k = i % 3, sz = [46, 38, 30][k];
    z.style.fontSize = sz + 'px';
    z.style.left = (852 + k * 16 - 46 * ph) + 'px'; z.style.top = (282 - k * 30 - 70 * ph) + 'px';
    z.style.opacity = ph < .25 ? ph / .25 : 1 - (ph - .25) / .75;
    z.style.display = i < 3 ? '' : 'none';
  });
  const c = EV.find(e => e.cap && t >= e.t0 && t < e.t1); cap.textContent = c ? c.cap : '';
};
render(0);
</script></body></html>'''

async def main(mode):
    open('/home/claude/mock/door.html', 'w').write(HTML)
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await br.new_page(viewport={"width": 1456, "height": 816}, device_scale_factor=0.5)
        await pg.goto("http://localhost:8790/door.html"); await pg.wait_for_timeout(1500)
        END = await pg.evaluate("END")
        if mode == 'check':
            ts = [int(END * k / 11) for k in range(12)]
            ims = []
            for t in ts:
                await pg.evaluate(f"render({t})"); await pg.screenshot(path='/home/claude/mock/_d.png')
                ims.append(Image.open('/home/claude/mock/_d.png').convert('RGB'))
            w, h = ims[0].size; sh = Image.new('RGB', (w * 3, h * 4))
            for k, im in enumerate(ims): sh.paste(im, ((k % 3) * w, (k // 3) * h))
            sh.resize((w * 3 * 2 // 3, h * 4 * 2 // 3)).save('/home/claude/mock/dcheck.png'); print(END, ts)
        else:
            STEP = 70; SPD = 2; frames = []
            TA = await pg.evaluate("T_ALL")
            ts = list(range(0, int(TA), STEP * SPD)) + list(range(int(TA), int(END) + 1, STEP))
            for t in ts:
                await pg.evaluate(f"render({t})"); await pg.screenshot(path='/home/claude/mock/_d.png')
                frames.append(Image.open('/home/claude/mock/_d.png').convert('RGB'))
            mont = Image.new('RGB', (frames[0].width, frames[0].height * 3))
            for k, fi in enumerate([len(frames)//4, len(frames)//2, len(frames)*3//4]): mont.paste(frames[fi], (0, k * frames[0].height))
            pal = mont.quantize(colors=200)
            q = [f.quantize(palette=pal, dither=Image.Dither.NONE) for f in frames]
            durs = [STEP] * len(q); durs[-1] = 1500
            q[0].save('/home/claude/mock/문_노크_시안.gif', save_all=True, append_images=q[1:], duration=durs, loop=0, optimize=True)
            print(len(q), 'frames', END)
        await br.close()
asyncio.run(main(sys.argv[1] if len(sys.argv) > 1 else 'check'))
