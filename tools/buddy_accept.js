// 받은 서로이웃 신청 수락. acceptAll('<블로그>') → {ok:[수락한 id], bad:[[id,이유]], left:[남은 id]} 또는 'login'
// skip: 정규식에 걸리는 신청(이름·메시지)은 받지 않고 남겨 둔다(거절 버튼은 누르지 않음).
const BUDDY_SKIP = /카지노|바카라|토토|도박|베팅|성인용|출장\s?안마|조건\s?만남|19금|작업대출|내구제/;
async function acceptAll(blog, max = 25) {
  const U = 'https://admin.blog.naver.com/BuddyInviteReceivedManage.naver?blogId=' + blog;
  const list = async () => { await page.goto(U); await sleep(1800); if (/nidlogin|nid\.naver/.test(page.url())) return 'login';
    return await page.evaluate(() => [...document.querySelectorAll('input[name=targetBlogId]')].map(e => [e.value, e.closest('tr').innerText.replace(/\s+/g, ' ')])); };
  if (!page || !tabs.length) { await openTab(U); await sleep(1500); }
  let L = await list(); if (L === 'login') return 'login';
  const ok = [], bad = [], t0 = Date.now();
  for (const [id, txt] of L.slice(0, max)) {
    if (Date.now() - t0 > 90000) break;
    if (BUDDY_SKIP.test(txt)) { bad.push([id, '건너뜀']); continue; }
    try {
      await page.goto('https://admin.blog.naver.com/BuddyAccept.naver?blogId=' + blog + '&targetBlogId=' + encodeURIComponent(id) + '&acceptyn=true'); await sleep(900);
      const t = await page.evaluate(() => document.body.innerText);
      if (!/신청을 수락합니다/.test(t)) { bad.push([id, t.trim().slice(0, 80)]); continue; }
      await page.locator('input[type=image]').first().click(); await sleep(1200);
      ok.push(id);
    } catch (e) { bad.push([id, String(e).slice(0, 100)]); }
  }
  L = await list(); const left = L === 'login' ? [] : L.map(x => x[0]);
  return { ok: ok.filter(x => !left.includes(x)), bad: bad.concat(ok.filter(x => left.includes(x)).map(x => [x, '아직 남아 있음'])), left };
}
globalThis.acceptAll = acceptAll;
