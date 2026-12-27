// 이웃 1천 이하 블로그의 공개 인기글에서 되풀이되는 말을 세는 도구 (보기만).
// Aside repl에서 불러와 쓴다. 남의 글 제목·블로그 이름은 저장하거나 밖으로 옮기지 않는다.
// popIds(검색어들) → 후보 블로그 / popCollect(주제, 곳 수, 조회 한도) → 인기글 / popCount(말, [같은 말]) → 글·블로그·조회 수
globalThis.POP = globalThis.POP || { ids: [], posts: [], blogs: 0, looked: 0 };
globalThis.POP_MINE = ['sch733', 'sch731', 'changup_number', 'salkka_malkka_', 'hyub33', 'hyub34'];
globalThis.popIds = async function (words) {
  await page.goto('https://section.blog.naver.com/BlogHome.naver'); await page.waitForTimeout(2500);
  if (/nidlogin|captcha/i.test(page.url())) return 'stop';
  const ids = [];
  for (const w of words) for (const p of [1, 2, 3]) {
    const r = await page.evaluate(async ([w, p]) => {
      const f = t => new Date(t + 9 * 36e5).toISOString().slice(0, 10), n = Date.now();
      const x = await fetch('/ajax/SearchList.naver?countPerPage=7&currentPage=' + p + '&endDate=' + f(n) + '&keyword=' + encodeURIComponent(w) + '&orderBy=sim&startDate=' + f(n - 7 * 864e5) + '&type=post');
      if (x.status !== 200) return 'HTTP ' + x.status;
      try { return JSON.parse((await x.text()).replace(/^\)\]\}',\s*/, '')).result.searchList.map(i => i.domainIdOrBlogId); } catch (e) { return 'BAD'; }
    }, [w, p]);
    if (!Array.isArray(r)) { POP.stop = r; return 'stop ' + r; }
    for (const i of r) if (!ids.includes(i) && !POP_MINE.includes(i)) ids.push(i);
    await page.waitForTimeout(1200);
  }
  POP.ids = ids; return ids.length;
};
globalThis.popCollect = async function (topic, want, maxLook) {
  if (!/m\.blog\.naver\.com/.test(page.url())) { await page.goto('https://m.blog.naver.com/PostList.naver?blogId=sch733'); await page.waitForTimeout(2500); }
  const t0 = Date.now(); let got = POP.posts.filter(x => x.t === topic).map(x => x.b).filter((v, i, a) => a.indexOf(v) === i).length, looked = 0;
  while (POP.ids.length && got < want && looked < maxLook && Date.now() - t0 < 95000) {
    const id = POP.ids.shift(); looked++;
    const r = await page.evaluate(async id => {
      const K = '_pop_seen_v1', S = JSON.parse(localStorage.getItem(K) || '{}'), now = Date.now();
      for (const k in S) if (now - S[k] > 30 * 864e5) delete S[k];
      if (S[id]) return { skip: 'seen' };
      const g = async u => { const x = await fetch(u, { credentials: 'include' }); if (x.status !== 200) return { bad: x.status }; return x.json().catch(() => ({ bad: 'json' })); };
      const a = await g('/api/blogs/' + id); if (a.bad) return { bad: a.bad };
      S[id] = now; localStorage.setItem(K, JSON.stringify(S));
      const i = a.result || {}; if (i.officialBlog || !(i.subscriberCount <= 1000)) return { skip: 'big' };
      await new Promise(r => setTimeout(r, 700));
      const p = await g('/api/blogs/' + id + '/popular-post-list'); if (p.bad) return { bad: p.bad };
      return { posts: ((p.result || {}).popularPostList || []).filter(x => x.allOpenPost && x.viewCount > 0 && now - x.addDate < 180 * 864e5).map(x => ({ n: x.titleWithInspectMessage, v: x.viewCount })) };
    }, id);
    if (r.bad) { if (r.bad === 404 || r.bad === 400) continue; POP.stop = r.bad; return 'stop ' + r.bad; }
    if (r.posts && r.posts.length) { got++; r.posts.forEach(x => POP.posts.push({ t: topic, b: id, n: x.n, v: x.v })); }
    if (r.skip !== 'seen') await page.waitForTimeout(1300);
  }
  return { topic, got, looked, left: POP.ids.length, posts: POP.posts.filter(x => x.t === topic).length };
};
globalThis.popCount = function (topic, word, same) {
  const z = s => s.replace(/&[#\w]+;/g, '').replace(/\s+/g, '').toLowerCase(), W = [word, ...(same || [])].map(z);
  const m = POP.posts.filter(x => (!topic || x.t === topic) && W.some(w => z(x.n).includes(w))), v = m.map(x => x.v);
  return { word, posts: m.length, blogs: new Set(m.map(x => x.b)).size, min: v.length ? Math.min(...v) : 0, max: v.length ? Math.max(...v) : 0 };
};
