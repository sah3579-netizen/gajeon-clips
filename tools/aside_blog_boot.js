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
  const [fc] = await Promise.all([page.waitForEvent('filechooser',{timeout:15000}), page.getByRole('button',{name:'동영상 추가'}).first().click()]);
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
