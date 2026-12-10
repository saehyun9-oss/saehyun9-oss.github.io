const { chromium } = require('playwright');
const path = require('path');
const FONT = process.env.FONT_DIR || '/tmp/font/package/dist/web/static/';   // npm pack pretendard 로 받은 폴더
(async () => {
  const mode = process.argv[2] || 'natural';
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1456, height: 816 }, deviceScaleFactor: +(process.env.DSF||1) });
  p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => m.type()==='error' && console.log('CERR', m.text()));
  await p.route('**/cdn.jsdelivr.net/**', async (route) => {
    const u = route.request().url();
    if (u.endsWith('.css')) {
      const css = ['Thin','ExtraLight','Light','Regular','Medium','SemiBold','Bold','ExtraBold','Black'].map((w,i)=>`@font-face{font-family:Pretendard;font-weight:${(i+1)*100};src:url(https://cdn.jsdelivr.net/f/Pretendard-${w}.woff2) format('woff2')}`).join('');
      return route.fulfill({ contentType: 'text/css', body: css });
    }
    const m = u.match(/Pretendard-(\w+)\.woff2/);
    if (m) return route.fulfill({ path: path.join(FONT, 'woff2', `Pretendard-${m[1]}.woff2`) });
    route.abort();
  });
  await p.goto('http://localhost:8811/index.html?scene=11');
  await p.waitForTimeout(2500);
  for (let i = 0; i < 80; i++) {
    if (await p.$('.cyc-scr')) break;
    await p.mouse.click(728, 420); await p.waitForTimeout(450);
  }
  console.log('at cycle', !!(await p.$('.cyc-scr')));
  if (mode === 'pour') {
    await p.waitForSelector('.cyc-grp.shift', { timeout: 90000 });
    for (let k = 0; k < 9; k++) { await p.waitForTimeout(1300); await p.screenshot({ path: `${__dirname}/pour_${k}.png` }); }
    await p.waitForSelector('.cyc-p.on', { timeout: 30000 }); await p.waitForTimeout(800);
    await p.screenshot({ path: `${__dirname}/pour_end.png` });
  }
  const shots = mode === 'pour' ? [] : mode === 'natural' ? [1500, 3500, 7000, 12000, 18000, 24000, 30000, 36000] : [3000];
  let last = 0;
  for (const s of shots) { await p.waitForTimeout(s - last); last = s; await p.screenshot({ path: `${__dirname}/site_${mode}_${s}.png` }); }
  if (mode === 'click') { await p.mouse.click(728, 420); await p.waitForTimeout(800); await p.screenshot({ path: `${__dirname}/site_click_done.png` }); }
  const info = await p.evaluate(() => ({ rn: document.querySelectorAll('.rn').length, pile: document.querySelectorAll('.cyc-pile .rn').length, txt: document.querySelector('.cyc-p')?.className, top: (()=>{const sf=document.querySelector('.cyc-scr')?._cycSurf; return sf? Math.round(Math.min(...sf)) : null})(), shift: document.querySelector('.cyc-grp')?.className }));
  console.log(JSON.stringify(info));
  await p.mouse.click(728, 420); await p.waitForTimeout(1500);
  console.log('after next', !!(await p.$('.e-final')));
  await b.close();
})();
