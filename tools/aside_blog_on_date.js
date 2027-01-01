// 1/1 허브: 날짜를 골라 예약 발행해요(publishV2는 오늘 날짜만 됨). 하루 글을 전날 밤에 걸어 둘 때 써요.
// aside_blog_boot.js를 먼저 불러온 뒤 같은 방법(page → ctx.page)으로 불러와요.
// 쓰기: await publishOn(P, '2027-01-02', '11:30')          → 날짜, 시각, 카테고리, 주제, 태그가 모두 맞을 때만 발행을 눌러요
//       await publishOn(P, '2027-01-02', '11:30', {dry:true}) → 발행은 누르지 않고 칸만 채워 보여 줘요
globalThis.pickDate = async function(date){
  const [y,mo,d] = date.split('-').map(Number); const pad = n=>String(n).padStart(2,'0'); const want = y+'. '+pad(mo)+'. '+pad(d);
  const val = async()=> await page.evaluate(()=>document.querySelector('input[class*="input_date"]')?.value);
  if (await val() === want) return want;
  await page.locator('input[class*="input_date"]').click(); await sleep(900);
  for (let k=0;k<12;k++){
    const now = await page.evaluate(()=>{ const e=[...document.querySelectorAll('.ui-datepicker')].find(e=>e.offsetParent); return e ? [parseInt(e.querySelector('.ui-datepicker-year').textContent), parseInt(e.querySelector('.ui-datepicker-month').textContent)] : null; });
    if (!now) return 'no picker';
    if (now[0]===y && now[1]===mo) break;
    await page.locator('.ui-datepicker-next').first().click(); await sleep(400);
  }
  await page.evaluate((d)=>{ const e=[...document.querySelectorAll('.ui-datepicker')].find(e=>e.offsetParent); const b=[...e.querySelectorAll('td button')].find(b=>b.textContent.trim()===String(d)); if (b) b.click(); }, d); await sleep(700);
  return await val();
};
globalThis.publishOn = async function(P, date, hhmm, opt){
  if (!(await page.evaluate(()=>!!document.querySelector('.layer_popup__VVWW8 input[placeholder*="태그 입력"]')))) { await page.locator('button.publish_btn__v_kS9').click(); await sleep(1200); }
  await page.evaluate(()=>document.querySelector('.layer_popup__VVWW8 [aria-label="카테고리 목록 버튼"]').click()); await sleep(900);
  await page.evaluate((cat)=>{ const l=document.querySelector('.layer_popup__VVWW8'); const lab=[...l.querySelectorAll('label')].find(x=>x.textContent.replace('하위 카테고리','').trim()===cat); if(lab) lab.click(); }, P.cfg['카테고리']); await sleep(500);
  const tp = await page.evaluate(()=>document.querySelector('.layer_popup__VVWW8 [aria-label="주제 목록 버튼"]').textContent);
  if (!tp.includes(P.cfg['주제'])) { await page.evaluate(()=>document.querySelector('.layer_popup__VVWW8 [aria-label="주제 목록 버튼"]').click()); await sleep(900);
    await page.evaluate((t)=>{ const lab=[...document.querySelectorAll('label')].find(e=>e.textContent.trim()===t); if(lab){ lab.click(); [...document.querySelectorAll('button')].filter(b=>b.textContent.trim()==='확인').pop().click(); } }, P.cfg['주제']); await sleep(700); }
  const have0 = await panelTagText();
  await page.evaluate(async ({tags,have})=>{ const inp=document.querySelector('input[placeholder*="태그 입력"]'); const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;
    for (const t of tags){ if (have.includes('#'+t+'#') || have.endsWith('#'+t)) continue; inp.focus(); setter.call(inp,t); inp.dispatchEvent(new Event('input',{bubbles:true})); for (const type of ['keydown','keypress','keyup']) inp.dispatchEvent(new KeyboardEvent(type,{key:'Enter',code:'Enter',keyCode:13,which:13,bubbles:true})); await new Promise(r=>setTimeout(r,300)); } }, {tags:P.tags, have:have0});
  await page.evaluate(()=>{ const l=document.querySelector('.layer_popup__VVWW8'); if(!document.querySelector('#open_public').checked) l.querySelector('label[for="open_public"]').click(); for (const name of ['댓글허용','공감허용','검색허용']) { const lab=[...l.querySelectorAll('label')].find(x=>x.textContent.trim()===name); const c=lab&&document.getElementById(lab.getAttribute('for')); if(c&&!c.checked) lab.click(); } });
  await page.evaluate(()=>{ const l=document.querySelector('.layer_popup__VVWW8'); const lab=[...l.querySelectorAll('label')].find(x=>x.textContent.trim()==='예약'); if(lab) lab.click(); }); await sleep(800);
  await pickDate(date);
  const [h,m] = hhmm.split(':');
  await page.evaluate(({h,m})=>{ const set=(sel,v)=>{ const e=document.querySelector(sel); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(e,v); e.dispatchEvent(new Event('change',{bubbles:true})); }; set('select[class*="hour_option"]',h); set('select[class*="minute_option"]',m); }, {h,m}); await sleep(600);
  const st = await page.evaluate(()=>{ const l=document.querySelector('.layer_popup__VVWW8'); const rad=n=>[...l.querySelectorAll('input[type=radio]')].find(r=>l.querySelector('label[for="'+r.id+'"]')?.textContent.trim()===n)?.checked; return {cat:l.querySelector('[aria-label="카테고리 목록 버튼"]').textContent.replace('하위 카테고리','').trim(), topic:l.querySelector('[aria-label="주제 목록 버튼"]').textContent, pub:document.querySelector('#open_public').checked, resv:rad('예약'), d:l.querySelector('input[class*="input_date"]')?.value, h:l.querySelector('select[class*="hour_option"]')?.value, m:l.querySelector('select[class*="minute_option"]')?.value}; });
  st.tags = (await panelTagText()).split('#').filter(Boolean);
  const ok = st.cat===P.cfg['카테고리'] && st.topic.includes(P.cfg['주제']) && st.pub && st.resv && st.d.replace(/\. /g,'-')===date && (st.h+':'+st.m)===hhmm && P.tags.every(t=>st.tags.includes(t.replace(/\s+/g,'')));
  if (!ok || (opt && opt.dry)) return {ok: opt && opt.dry ? 'dry' : false, match: ok, st};
  await page.evaluate(()=>{ const l=document.querySelector('.layer_popup__VVWW8'); [...l.querySelectorAll('button')].filter(b=>b.textContent.trim()==='발행').pop().click(); });
  await sleep(7000); const url = page.url(); return {ok: /PostView|PostList/.test(url), url, st};
};
console.log('on_date ok');
