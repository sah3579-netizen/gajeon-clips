globalThis.fetchPost = async function(repo, folder){
  const RAW='https://raw.githubusercontent.com/sah3579-netizen/'+repo+'/main/blog/';
  const dir = path.join(pwd, 'posts', folder); await fs.mkdir(dir, {recursive:true});
  const md = await (await fetch(RAW+encodeURIComponent(folder)+'/'+encodeURIComponent('본문.md'))).text();
  const files = [...md.matchAll(/^!\[[^\]]*\]\((.+?)\)\s*$/gm)].map(m=>m[1]);
  for (const f of files) { const r = await fetch(RAW+encodeURIComponent(folder)+'/'+encodeURIComponent(f)); await fs.writeFile(path.join(dir,f), Buffer.from(await r.arrayBuffer())); }
  const get = async n => (await (await fetch(RAW+encodeURIComponent(folder)+'/'+encodeURIComponent(n))).text()).trim();
  const title = await get('제목.txt'), tags = await get('태그.txt'), conf = await get('설정.txt');
  const cfg = Object.fromEntries(conf.split('\n').map(l=>l.split(/:\s*/)).filter(a=>a.length>=2).map(a=>[a[0].trim(), a.slice(1).join(':').trim()]));
  return {dir, md, files, title, tags: [...new Set(tags.split(',').map(s=>s.trim()).filter(Boolean))], cfg};
};
globalThis.plain = l => l.replace(/^## /,'').replace(/^> /,'').replace(/\{\/?빨강\}/g,'').replace(/\*\*/g,'').replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g,'$1');
globalThis.esc2 = s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
globalThis.inl2 = function(s, sz, allBold){
  let out=''; const re=/(\{빨강\}[\s\S]*?\{\/빨강\}|\*\*[\s\S]+?\*\*|\[[^\]]+\]\(https?:[^)]+\))/g; let last=0, m;
  const span=(t,b,red)=>`<span style="font-size:${sz}px;font-weight:${b?'bold':'normal'}${red?';color:#ff0000':''}">${b?'<b>'+t+'</b>':t}</span>`;
  const pl=(t,red,b)=>{ let o='', l2=0, mm; const r2=/\*\*([\s\S]+?)\*\*/g; while((mm=r2.exec(t))){ if(mm.index>l2) o+=span(esc2(t.slice(l2,mm.index)),allBold||b,red); o+=span(esc2(mm[1]),true,red); l2=r2.lastIndex;} if(l2<t.length) o+=span(esc2(t.slice(l2)),allBold||b,red); return o; };
  while((m=re.exec(s))){ if(m.index>last) out+=pl(s.slice(last,m.index),false,false); const tk=m[0];
    if(tk.startsWith('{빨강}')) out+=pl(tk.slice(4,-5),true,false);
    else if(tk.startsWith('**')) out+=span(esc2(tk.slice(2,-2)),true,false);
    else { const mm=tk.match(/^\[([^\]]+)\]\((.+)\)$/); out+=span(esc2(mm[1]),allBold,false); }
    last=re.lastIndex; }
  if(last<s.length) out+=pl(s.slice(last),false,false);
  return out || `<span style="font-size:${sz}px;font-weight:normal"><br></span>`;
};
globalThis.blockHtml = function(block, isLast){
  const L = block.replace(/^\n+|\n+$/g,'').split('\n'); let out=''; let q=[]; let after=false;
  const flush=()=>{ if(q.length){ out+='<blockquote>'+q.map(x=>'<p>'+inl2(x,19,false)+'</p>').join('')+'</blockquote>'; q=[];} };
  for(const l of L){
    if(l.startsWith('> ')){ q.push(l.slice(2)); continue; }
    flush();
    if(l.startsWith('## ')) out+='<p style="text-align:left">'+inl2(l.slice(3),19,true)+'</p>';
    else if(l.trim()==='') out+='<p style="text-align:left">'+inl2('',13,false)+'</p>';
    else { out+='<p style="text-align:left">'+inl2(l, after?15:13, false)+'</p>'; if(isLast && l.trim()==='―') after=true; }
  }
  flush(); return out;
};
globalThis.pasteH = async function(html, text){
  const name = await page.evaluate(()=>{const f=document.activeElement; return f && f.tagName==='IFRAME' ? (f.name||f.id) : null;});
  const f = page.frames().filter(f=>f.name()===name).pop(); if(!f) throw new Error('no input frame');
  await f.evaluate(({html,text})=>{const dt=new DataTransfer(); dt.setData('text/html',html); dt.setData('text/plain',text); (document.activeElement||document.body).dispatchEvent(new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true}));},{html,text});
  await sleep(2000);
};
globalThis.focusEnd = async function(){ await page.locator('.se-component.se-text .se-text-paragraph').last().click(); };
globalThis.addImg2 = async function(file){ const n0=await page.locator('.se-component.se-image').count(); const [fc] = await Promise.all([page.waitForEvent('filechooser',{timeout:15000}), page.locator('button.se-image-toolbar-button').first().click()]); await fc.setFiles(file); for(let i=0;i<30;i++){ if(await page.locator('.se-component.se-image').count()>n0) break; await sleep(1000);} await sleep(3000); };
globalThis.addVid = async function(file, title){
  await page.locator('button.se-video-toolbar-button').first().click();
  const [fc] = await Promise.all([page.waitForEvent('filechooser',{timeout:15000}), page.locator('button.nvu_local').first().click()]);
  await fc.setFiles(file);
  await page.getByText('업로드 완료').first().waitFor({timeout:90000});
  await page.locator('input[placeholder^="제목을 입력하세요"], textarea[placeholder^="제목을 입력하세요"]').first().fill([...title].slice(0,40).join(''));
  await page.getByRole('button',{name:'완료', exact:true}).first().click(); await page.locator('.se-component.se-video').last().waitFor(); await sleep(2000);
};
globalThis.alignLeft = async function(){
  await focusEnd(); await page.keyboard.press('Control+A'); await sleep(400);
  await page.locator('button.se-align-center-toolbar-button, button[class*="se-align-"][class*="-toolbar-button"]').first().click();
  await page.locator('button.se-toolbar-option-icon-button', {hasText:'왼쪽 정렬'}).first().click(); await sleep(800);
  await page.keyboard.press('ArrowDown');
};
// select a whole paragraph via DOM range + mouse (shift-click), then link
globalThis.applyLinks = async function(P){
  for (const m of P.md.matchAll(/^\[([^\]]+)\]\((https?:[^)]+)\)\s*$/gm)) {
    const r = await page.evaluate((t)=>{ const p=[...document.querySelectorAll('.se-component.se-text .se-text-paragraph')].filter(p=>p.innerText.replace(/​/g,'').trim()===t).pop(); if(!p) return null; p.scrollIntoView({block:'center'}); const w=document.createTreeWalker(p,NodeFilter.SHOW_TEXT); let n,first=null,last=null; while(n=w.nextNode()){ if(n.data.replace(/​/g,'').length){ if(!first) first=n; last=n; } } const r1=document.createRange(); r1.setStart(first,0); r1.setEnd(first,1); const r2=document.createRange(); r2.setStart(last,last.data.length-1); r2.setEnd(last,last.data.length); const a=r1.getBoundingClientRect(), b=r2.getBoundingClientRect(); return [a.left+0.5, a.top+a.height/2, b.right-0.5, b.top+b.height/2]; }, m[1]);
    if (!r) throw new Error('link line not found: '+m[1]);
    await page.mouse.click(r[0], r[1]); await page.mouse.click(r[2], r[3], {modifiers:['Shift']});
    await page.locator('button.se-link-toolbar-button').last().click();
    const inp = page.locator('input.se-custom-layer-link-input'); await inp.waitFor({state:'visible', timeout:5000});
    await inp.fill(m[2]); await inp.press('Enter'); await sleep(1000);
  }
};
globalThis.verify = async function(P){
  const src = P.md.split('\n').filter(l=>l.trim() && !/^!\[/.test(l)).map(plain);
  const got = await page.evaluate(()=>({
    body:[...document.querySelectorAll('.se-component.se-text .se-text-paragraph, .se-component.se-quotation .se-text-paragraph')].map(p=>p.innerText.replace(/​/g,'')).filter(t=>t.trim() && t!=='출처 입력'),
    title: document.querySelector('.se-documentTitle .se-text-paragraph').innerText.replace(/​/g,''),
    links: [...document.querySelectorAll('.se-component span.se-link')].map(s=>s.innerText+' → '+s.dataset.href),
    red: [...document.querySelectorAll('.se-component.se-text span[style*="255, 0, 0"]')].length,
    align: [...document.querySelectorAll('.se-component.se-text .se-text-paragraph')].reduce((a,p)=>{const m=p.className.match(/align-(\w+)/);const k=m?m[1]:'none';a[k]=(a[k]||0)+1;return a;},{}),
    imgs: document.querySelectorAll('.se-component.se-image').length, vids: document.querySelectorAll('.se-component.se-video').length }));
  const diffs=[]; for(let i=0;i<Math.max(src.length,got.body.length);i++) if(src[i]!==got.body[i]) diffs.push(i+': ['+src[i]+'] vs ['+got.body[i]+']');
  const wantLinks=[...P.md.matchAll(/^\[([^\]]+)\]\((https?:[^)]+)\)\s*$/gm)].length;
  const ok = got.title===P.title && !diffs.length && got.imgs===P.files.filter(f=>!/\.mp4$/i.test(f)).length && got.vids===P.files.filter(f=>/\.mp4$/i.test(f)).length && got.links.length===wantLinks;
  return {ok, titleOk: got.title===P.title, lines: src.length+'/'+got.body.length, diffs: diffs.slice(0,5), links: got.links, wantLinks, red: got.red, align: got.align, imgs: got.imgs, vids: got.vids};
};
globalThis.writeBody = async function(P){
  const segs = P.md.split(/^!\[[^\]]*\]\((.+?)\)\s*$/m);
  await page.locator('.se-documentTitle .se-text-paragraph').first().click();
  await page.keyboard.insertText(P.title);
  await page.locator('.se-component.se-text .se-text-paragraph').first().click();
  let afterPaste = false;
  if (segs[0].trim()) { await pasteH(blockHtml(segs[0], segs.length===1), segs[0]); afterPaste = true; }
  for (let i=1;i<segs.length;i++){
    if (i%2===0){ if (!segs[i].trim()) continue; await focusEnd(); await pasteH(blockHtml(segs[i], i===segs.length-1), segs[i]); afterPaste = true; }
    else { if (!afterPaste) await focusEnd(); afterPaste = false;
      if (/\.mp4$/i.test(segs[i])) await addVid(path.join(P.dir, segs[i]), P.title); else await addImg2(path.join(P.dir, segs[i])); }
  }
  await alignLeft();
  await applyLinks(P);
  return await verify(P);
};
globalThis.clickByText = async function(sel, txt){ const r = await page.evaluate(({sel,txt})=>{const e=[...document.querySelectorAll(sel)].find(e=>e.offsetParent && e.innerText.trim().replace(/\s+/g,' ')===txt); if(!e) return null; e.scrollIntoView({block:'center'}); const b=e.getBoundingClientRect(); return [b.left+Math.min(10,b.width/2), b.top+b.height/2];},{sel,txt}); if(!r) throw new Error('no '+txt); await page.mouse.click(r[0], r[1]); await sleep(600); };
globalThis.pickIn = async function(txt){
  const btn = page.getByRole('button', {name: txt, exact: true});
  if (await btn.count()) { await btn.last().click(); return true; }
  try { await clickByText('label', txt); return true; } catch(e) { return false; }
};
globalThis.setPublish = async function(P){
  const open = await page.locator('input[placeholder*="태그 입력"]').isVisible().catch(()=>false);
  if (!open) await page.getByRole('button', {name:'발행', exact:true}).first().click();
  await page.getByRole('button', {name:'카테고리 목록 버튼'}).first().click();
  const okCat = await pickIn(P.cfg['카테고리']);
  await page.getByRole('link', {name:'주제 목록 버튼'}).first().click();
  const okTop = await pickIn(P.cfg['주제']);
  await page.getByRole('button', {name:'확인', exact:true}).last().click();
  const tb = page.locator('input[placeholder*="태그 입력"]');
  for (const t of P.tags) { await tb.fill(t); await tb.press('Enter'); await sleep(250); }
  const st = await page.evaluate(()=>({cat:[...document.querySelectorAll('button')].find(b=>/카테고리 목록/.test(b.getAttribute('aria-label')||''))?.innerText, top:[...document.querySelectorAll('a,button')].find(e=>/주제 목록/.test(e.getAttribute('aria-label')||''))?.innerText}));
  await page.keyboard.press('Escape'); await sleep(600);
  return {okCat, okTop, ...st, tags: P.tags.length};
};
globalThis.saveDraft = async function(){
  await page.getByRole('button', {name:'저장', exact:true}).first().click(); await sleep(3000);
  await page.getByRole('button', {name:/임시저장된 글 보기/}).first().click(); await sleep(1500);
  const s = await snapshot(page); const times = String(s.tree).match(/20\d\d\.\d\d\.\d\d \d\d:\d\d/g) || [];
  await page.keyboard.press('Escape'); await sleep(500);
  return times.slice(0,3);
};
// open editor; returns 'ok' or 'blocked'
globalThis.openEditor = async function(blog){
  await openTab('https://blog.naver.com/'+blog+'/postwrite'); await sleep(7000);
  const s = await snapshot(page, {interactive:true}); const m = String(s.tree).match(/작성 중인 글[\s\S]*?button "취소" \[ref=(e\d+)\]/);
  if (m) { await page.locator(m[1]).click(); return 'blocked-autosave'; }
  try { await page.evaluate(()=>1); } catch(e) { return /Vault/.test(String(e)) ? 'blocked' : 'error'; }
  await page.evaluate(()=>document.querySelector('button.se-help-panel-close-button')?.click());
  return 'ok';
};
// whole post: write, publish settings, always save
globalThis.processFolder = async function(repo, folder, blog){
  const P = await fetchPost(repo, folder);
  const st = await openEditor(blog);
  if (st !== 'ok') { await closeTab(page).catch(()=>{}); return {folder, status: st}; }
  let v=null, pub=null, err=null, saved=null;
  try { v = await writeBody(P); pub = await setPublish(P); }
  catch(e) { err = String(e).slice(0,200); }
  finally { saved = await saveDraft().catch(e=>'SAVE ERR '+String(e).slice(0,100)); }
  await closeTab(page).catch(()=>{});
  return {folder, status: (v&&v.ok&&!err)?'saved-ok':'saved-check', verify: v, publish: pub, err, saved};
};
console.log('boot ok');

// ===== 12/05 v2: paste-only writing, safe links, publish via DOM (works with hidden agent window) =====
globalThis.pasteTitle = async function(t){ await page.locator('.se-documentTitle .se-text-paragraph').first().click(); await pasteH('<span>'+esc2(t)+'</span>', t); };
globalThis.writeBodyV2 = async function(P){
  const segs = P.md.split(/^!\[[^\]]*\]\((.+?)\)\s*$/m);
  await pasteTitle(P.title);
  await page.locator('.se-component.se-text .se-text-paragraph').first().click();
  let afterPaste = false;
  if (segs[0].trim()) { await pasteH(blockHtml(segs[0], segs.length===1), segs[0]); afterPaste = true; }
  for (let i=1;i<segs.length;i++){
    if (i%2===0){ if (!segs[i].trim()) continue; await focusEnd(); await pasteH(blockHtml(segs[i], i===segs.length-1), segs[i]); afterPaste = true; }
    else { if (!afterPaste) await focusEnd(); afterPaste = false;
      if (/\.mp4$/i.test(segs[i])) await addVid(path.join(P.dir, segs[i]), P.title); else await addImg2(path.join(P.dir, segs[i])); }
  }
  await alignLeft();
};
globalThis.paraEnds = async function(pred){ return page.evaluate((pred)=>{ const f=new Function('t','return '+pred); const p=[...document.querySelectorAll('.se-component.se-text .se-text-paragraph')].filter(e=>!e.querySelector("span.se-link")&&f(e.innerText.replace(/​/g,'').trim())).pop(); if(!p) return null; p.scrollIntoView({block:'center'}); const sp=[...p.querySelectorAll('span')].filter(s=>s.textContent.replace(/​/g,'').length&&!s.querySelector('span')); return sp.map(s=>{ const w=document.createTreeWalker(s,NodeFilter.SHOW_TEXT); let n,t=null; while(n=w.nextNode()){ if(n.data.length) t=n; } const b=document.createRange(); b.setStart(t,t.data.length-1); b.setEnd(t,t.data.length); const B=b.getBoundingClientRect(); return [B.right-1, B.top+B.height/2]; }); }, pred); };
globalThis.insLink = async function(url){ await page.locator('button.se-link-toolbar-button').last().click(); const ip=page.locator('input.se-custom-layer-link-input'); await ip.waitFor({state:'visible', timeout:5000}); await ip.fill(url); await ip.press('Enter'); await sleep(1000); };
// link the last `text` chars at the end of the paragraph matching pred (caret click + Shift+ArrowLeft)
globalThis.linkTailOf = async function(pred, text, url){ await paraEnds(pred); await sleep(900); const ps=await paraEnds(pred); if(!ps) throw new Error('para not found for link: '+text); const a=ps[ps.length-1]; await page.mouse.click(a[0],a[1]); await sleep(300); await page.keyboard.down('Shift'); for(let k=0;k<[...text].length;k++) await page.keyboard.press('ArrowLeft'); await page.keyboard.up('Shift'); await insLink(url); };
// whole line whose text equals its url: insert linked copy at end, then delete the plain copy
globalThis.linkUrlOnly = async function(url){ const pred='t==='+JSON.stringify(url); let ps=await paraEnds(pred); if(!ps) throw new Error('url line not found'); await page.mouse.click(ps[ps.length-1][0], ps[ps.length-1][1]); await sleep(300); await insLink(url); ps=await paraEnds('t.startsWith('+JSON.stringify(url)+')'); await page.mouse.click(ps[0][0], ps[0][1]); await sleep(300); for(let k=0;k<url.length;k++) await page.keyboard.press('Backspace'); await sleep(600); };
// all links in md: whole lines and links at the end of a line
globalThis.applyLinksV2 = async function(P){
  for (const line of P.md.split('\n')) {
    const m = line.match(/\[([^\]]+)\]\((https?:[^)]+)\)\s*$/); if (!m) continue;
    const full = plain(line).trim();
    if (/^\[[^\]]+\]\(https?:[^)]+\)\s*$/.test(line.trim()) && m[1]===m[2]) await linkUrlOnly(m[2]);
    else {
      for (let attempt=0; attempt<2; attempt++) {
        const before = await page.evaluate(()=>[...document.querySelectorAll('.se-component span.se-link')].length);
        await linkTailOf('t==='+JSON.stringify(full), m[1], m[2]);
        const got = await page.evaluate(()=>[...document.querySelectorAll('.se-component span.se-link')].map(x=>x.innerText.replace(/\u200b/g,'').trim()+' → '+x.dataset.href));
        const okLink = got.length===before+1 && got.includes(m[1]+' → '+m[2]);
        if (okLink) break;
        await page.keyboard.press('Control+Z'); await sleep(900);   // wrong text linked: undo and retry once
        if (attempt===1) throw new Error('link landed on wrong text: '+m[1]);
      }
    }
  }
};
globalThis.countMdLinks = P => [...P.md.matchAll(/\[([^\]]+)\]\((https?:[^)]+)\)/g)].length;
// 발행 창에 들어 있는 태그 글자('#a#b…'). 태그에 '발'이 들어가도(예: 영통구청복합개발) 끊기지 않게 '발행 시간' 앞까지 읽는다(12/24)
globalThis.panelTagText = async()=> await page.evaluate(()=>{ const t=document.querySelector('.layer_popup__VVWW8').textContent; const a=t.indexOf('태그 편집#'); if(a<0) return ''; const s=t.slice(a+'태그 편집'.length); const b=s.search(/발행\s*시간/); return b>=0 ? s.slice(0,b) : (s.match(/^#[^발]*/)||[''])[0]; });
// publish panel via DOM. when = 'now' or 'HH:MM' (today). Returns state; clicks 발행 only if everything matches.
globalThis.publishV2 = async function(P, when){
  const L = () => document.querySelector('.layer_popup__VVWW8');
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
  if (when !== 'now') { const [h,m]=when.split(':'); await page.evaluate(()=>{ const l=document.querySelector('.layer_popup__VVWW8'); const lab=[...l.querySelectorAll('label')].find(x=>x.textContent.trim()==='예약'); if(lab) lab.click(); }); await sleep(800);
    await page.evaluate(({h,m})=>{ const set=(sel,v)=>{ const e=document.querySelector(sel); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(e,v); e.dispatchEvent(new Event('change',{bubbles:true})); }; set('select[class*="hour_option"]',h); set('select[class*="minute_option"]',m); }, {h,m}); await sleep(500); }
  const st = await page.evaluate(()=>{ const l=document.querySelector('.layer_popup__VVWW8'); const rad=n=>[...l.querySelectorAll('input[type=radio]')].find(r=>l.querySelector('label[for="'+r.id+'"]')?.textContent.trim()===n)?.checked; return {cat:l.querySelector('[aria-label="카테고리 목록 버튼"]').textContent.replace('하위 카테고리','').trim(), topic:l.querySelector('[aria-label="주제 목록 버튼"]').textContent, pub:document.querySelector('#open_public').checked, now:rad('현재'), resv:rad('예약'), h:l.querySelector('select[class*="hour_option"]')?.value, m:l.querySelector('select[class*="minute_option"]')?.value}; });
  st.tags = (await panelTagText()).split('#').filter(Boolean);
  const want = when==='now' ? st.now : (st.resv && (st.h+':'+st.m)===when);
  const ok = st.cat===P.cfg['카테고리'] && st.topic.includes(P.cfg['주제']) && st.pub && want && P.tags.every(t=>st.tags.includes(t.replace(/\s+/g,'')));
  if (!ok) return {ok:false, st};
  await page.evaluate(()=>{ const l=document.querySelector('.layer_popup__VVWW8'); [...l.querySelectorAll('button')].filter(b=>b.textContent.trim()==='발행').pop().click(); });
  await sleep(7000); const url = page.url(); return {ok: /PostView|PostList/.test(url), url, st};
};
// one fresh post per Aside run: open editor → write → links → verify → publish. On any failure: save draft (never leave unsaved).
// 12/06: right before writing, re-read the done list and the blog's recent titles (a run that waited hours may be stale)
globalThis.alreadyDone = async function(repo, folder, blog, title){
  const done = await (await fetch('https://raw.githubusercontent.com/sah3579-netizen/gajeon-clips/main/tools/blog_done.txt?t='+Date.now())).text();
  if (done.split('\n').some(l => l.startsWith(repo+'/'+folder+' |'))) return 'in blog_done.txt';
  const t = await (await fetch('https://blog.naver.com/PostTitleListAsync.naver?blogId='+blog+'&viewdate=&currentPage=1&categoryNo=0&parentCategoryNo=0&countPerPage=10')).text();
  const titles = [...t.matchAll(/"title":"([^"]*)"/g)].map(m=>{ try { return decodeURIComponent(m[1].replace(/\+/g,' ')); } catch(e){ return m[1]; } }).map(x=>x.replace(/&#39;/g,"'").replace(/&quot;/g,'"').replace(/&amp;/g,'&').trim());
  if (titles.includes(title.trim())) return 'same title already on blog';
  return null;
};
globalThis.postOne = async function(repo, folder, blog, when){
  const P = await fetchPost(repo, folder);
  const dup = await alreadyDone(repo, folder, blog, P.title); if (dup) return {folder, status:'skipped-duplicate', reason:dup};
  const e = await openEditor(blog); if (e!=='ok') { await closeTab(page).catch(()=>{}); return {folder, status:e}; }
  let v=null, pub=null, err=null;
  try { await writeBodyV2(P); await applyLinksV2(P); v = await verify(P);
    const linksOk = v.links.length===countMdLinks(P);
    if (v.titleOk && !v.diffs.length && linksOk && v.imgs===P.files.filter(f=>!/\.mp4$/i.test(f)).length && v.vids===P.files.filter(f=>/\.mp4$/i.test(f)).length) pub = await publishV2(P, when);
    else err = 'verify failed';
  } catch(x){ err = String(x).slice(0,200); }
  if (!pub || !pub.ok) { const saved = await saveDraft().catch(x=>'SAVE ERR '+String(x).slice(0,80)); return {folder, status:'saved-draft', err, verify:v, pub, saved}; }
  return {folder, status:'published', url:pub.url, when, verify:{lines:v.lines, imgs:v.imgs, vids:v.vids, links:v.links.length}};
};

// 12/19 [지도: 단지] 줄 → 네이버 지도(장소). 발행 전, 글쓰기 화면에서 writeBodyV2 다음에 호출.
// 줄 바로 위 '**① 이름** · 동 · …' 에서 동을 읽어 '동 이름' → '이름' 순으로 검색, 주소에 region(예 '수원시')이 있고
// 이름(공백·'아파트' 뺌)이 서로 포함되는 결과가 정확히 1개일 때만 넣는다. 아니면 그 줄은 그대로 두고 skipped 에 적는다.
globalThis.insertMapsV1 = async function(P, region){
  const norm = s => s.replace(/\s+/g,'').replace(/아파트$/,'').replace(/아파트/g,'');
  const lines = P.md.split('\n'); const jobs=[];
  for (let i=0;i<lines.length;i++){ const m=lines[i].trim().match(/^\[지도:\s*(.+?)\]$/); if(!m) continue;
    let dong=''; for (let k=i-1;k>=Math.max(0,i-6);k--){ const h=lines[k].match(/^\*\*.+?\*\*\s*·\s*([^·]+?)\s*·/); if(h){ dong=h[1].trim(); break; } }
    jobs.push({line:lines[i].trim(), name:m[1].trim(), dong}); }
  const rowsNow = async()=> await page.evaluate(()=>[...document.querySelectorAll('button.se-place-add-button')].map(b=>{ const li=b.closest('li')||b.parentElement.parentElement; return li.innerText.replace(/\s+/g,' ').trim(); }));
  const search = async(q)=>{ const before=(await rowsNow()).join('|'); const inp=page.locator('input[placeholder="장소명을 입력하세요."]').first(); await inp.fill(q); await page.locator('button.se-place-search-button').click(); for(let k=0;k<12;k++){ await sleep(500); if((await rowsNow()).join('|')!==before) break; } return await rowsNow(); };
  const paraEnd = async(txt)=>{ const r=await page.evaluate((txt)=>{ const p=[...document.querySelectorAll('.se-component.se-text .se-text-paragraph')].find(p=>p.innerText.replace(/\u200b/g,'').trim()===txt); if(!p) return null; p.scrollIntoView({block:'center'}); const b=p.getBoundingClientRect(); return [b.right-3,b.top+b.height/2]; }, txt); if(!r) return false; await page.mouse.click(r[0],r[1]); await page.keyboard.press('End'); return true; };
  const done=[], skipped=[];
  for (const j of jobs){
    if (!(await paraEnd(j.line))) { skipped.push(j.name+'(줄 없음)'); continue; }
    await page.locator('button.se-map-toolbar-button').click(); await sleep(800);
    let pick=-1, rows=[];
    for (const q of [j.dong? j.dong+' '+j.name : null, j.name].filter(Boolean)){
      rows = await search(q);
      const ok = rows.map((r,i)=>[r,i]).filter(([r])=>(!region||r.includes(region)) && (norm(r.split(/ (경기도|서울|인천|부산|대구|광주|대전|울산|세종|강원|충청|전라|경상|제주)/)[0]).includes(norm(j.name)) || norm(j.name).includes(norm(r.split(' ')[0]))) && !/(상가|관리사무소|경비실|주차장|대피소|공인중개|테니스장|농구장|배드민턴장|ATM|편의점|GS25|CU|이마트24)/.test(r.split(/ (경기도|서울)/)[0]));
      if (ok.length===1) { pick=ok[0][1]; break; }
      const exact = ok.filter(([r])=>/아파트$/.test(r.split(/ (경기도|서울|인천)/)[0])); if (exact.length===1) { pick=exact[0][1]; break; }
    }
    if (pick<0) { await page.keyboard.press('Escape'); await sleep(500); skipped.push(j.name+'(검색 결과 불확실: '+rows.slice(0,2).join(' / ')+')'); continue; }
    // 줄 글자를 지우고(빈 줄) 그 자리에 지도
    await page.keyboard.press('Escape'); await sleep(500);
    await paraEnd(j.line); for (let k=0;k<[...j.line].length;k++) await page.keyboard.press('Backspace'); await sleep(300);
    // 지운 뒤 팝업이 닫혔으면 다시 연다
    if (!(await page.locator('input[placeholder="장소명을 입력하세요."]').count())) { await page.locator('button.se-map-toolbar-button').click(); await sleep(800); }
    const want = rows[pick]; rows = await search(want.split(/ (경기도|서울|인천|부산|대구|광주|대전|울산|세종|강원|충청|전라|경상|제주)/)[0]); const idx = rows.indexOf(want); 
    if (idx<0) { await page.keyboard.press('Escape'); skipped.push(j.name+'(다시 검색 실패 — 줄 지워짐, 확인 필요)'); continue; }
    await page.evaluate((i)=>document.querySelectorAll('button.se-place-add-button')[i].click(), idx); await sleep(700);
    await page.evaluate(()=>[...document.querySelectorAll('button.se-popup-button-confirm')].find(b=>b.offsetParent).click()); await sleep(1800);
    done.push(j.name+' → '+want);
  }
  return {done, skipped, removedLines: jobs.filter(j=>done.some(d=>d.startsWith(j.name+' →'))).map(j=>j.line)};
};
// insertMapsV1 뒤 검증용: 지도로 바뀐 줄을 뺀 원고로 verify
globalThis.verifyAfterMaps = async function(P, removedLines){ const P2={...P, md:P.md.split('\n').filter(l=>!removedLines.includes(l.trim())).join('\n')}; return await verify(P2); };
// 12/24 사용자 "ㄱㄱ": 지도를 못 넣은 '[지도: …]' 줄은 글자로 남기지 않고 그 줄을 지우고 올린다. insertMapsV1 다음에 호출.
// removedLines = 원고의 지도 줄 전부(지도로 바뀐 줄 + 지운 줄) → verifyAfterMaps(P, D.removedLines). left 가 비어 있지 않으면 발행하지 않는다.
globalThis.dropMapLinesV1 = async function(P){
  const isMap = l => /^\[지도:\s*.+\]$/.test(l.trim());
  const left = async()=> await page.evaluate(()=>[...document.querySelectorAll('.se-component.se-text .se-text-paragraph')].map(p=>p.innerText.replace(/\u200b/g,'').trim()).filter(t=>/^\[지도:/.test(t)));
  const idOf = async(txt)=> await page.evaluate((txt)=>{ const p=[...document.querySelectorAll('.se-component.se-text .se-text-paragraph')].filter(p=>p.innerText.replace(/\u200b/g,'').trim()===txt).pop(); return p ? p.id : null; }, txt);
  const dropped=[];
  for (const txt of await left()){
    const pred='t==='+JSON.stringify(txt); if (!(await paraEnds(pred))) continue; await sleep(700);
    const ps=await paraEnds(pred), id=await idOf(txt), a=ps[ps.length-1];
    await page.mouse.click(a[0],a[1]); await sleep(300); await page.keyboard.press('End'); await sleep(150);
    for (let k=0;k<[...txt].length;k++) await page.keyboard.press('Backspace'); await sleep(500);
    const now = await page.evaluate((id)=>{ const p=document.getElementById(id); return p ? p.innerText.replace(/\u200b/g,'').trim() : null; }, id);
    if (now!=='') continue;                                  // 줄이 비지 않았으면 더 누르지 않는다(left·verify 에서 걸림)
    await page.keyboard.press('Backspace'); await sleep(600); dropped.push(txt);
  }
  return {dropped, left: await left(), removedLines: P.md.split('\n').map(l=>l.trim()).filter(isMap)};
};
console.log('boot v2 ok');
