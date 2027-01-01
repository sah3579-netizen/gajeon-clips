// 우리 네이버 블로그 조회수 재기 (보기만). Aside repl 에서 boot 와 같은 방법으로 불러온다:
//   let s = await (await fetch('https://raw.githubusercontent.com/sah3579-netizen/gajeon-clips/main/tools/blog_stats.js?t='+Date.now())).text(); s = s.replace(/\bpage\b/g,'ctx.page');
//   const AFs = Object.getPrototypeOf(async function(){}).constructor; await (new AFs('ctx','openTab','sleep','fetch', s))({ get page(){ return page; } }, openTab, sleep, fetch);
// 그 블로그 주인으로 로그인된 프로필에서만 된다. 로그인 화면이면 'login' 을 돌려준다.
//   const S = await statAll('sch733','2026-12-01','2026-12-23');                         // 하루 조회·글별 조회·유입·검색어
//   const R = await statReport('sch733', S, '2026-12-01','2026-12-23', [['2026-12-17','2026-12-23']]);   // 주별 요약을 찍고 글 목록을 돌려준다
globalThis.statAll = async (BLOG, FROM, TO) => {
  await openTab('https://blog.stat.naver.com/blog/user/referer/total?blogId='+BLOG+'&isIE8=false'); await sleep(4000);
  if (/nidlogin/.test(page.url())) return 'login';
  return await page.evaluate(async ([from,to]) => {
    const J=async p=>{ for(let k=0;k<3;k++){ try{ const r=await fetch('/api/blog/'+p+'&exclude=&_='+Date.now(),{credentials:'include'}); return await r.json(); }catch(e){ await new Promise(r=>setTimeout(r,500)); } } return {}; };
    const get=(j,id)=>{ const d=((j.result||{}).statDataList||[]).find(x=>x.dataId===id); return d&&d.data&&d.data.rows; };
    const days=[]; for(let d=new Date(from+'T00:00:00Z'); d<=new Date(to+'T00:00:00Z'); d.setUTCDate(d.getUTCDate()+1)) days.push(d.toISOString().slice(0,10));
    const cv={}, posts={}, ref={}, q={};
    // visit/cv 는 준 날짜까지 15일치를 돌려준다
    for (let i=days.length-1;i>=0;i-=15){ const v=get(await J('visit/cv?timeDimension=DATE&startDate='+days[i]),'cv'); if(v) v.date.forEach((d,k)=>{ cv[d]=v.total[k]; }); }
    for (let i=0;i<days.length;i+=4) await Promise.all(days.slice(i,i+4).map(async d=>{
      const [a,b,c]=await Promise.all([J('user/referer/total?timeDimension=DATE&startDate='+d),J('user/referer/search?timeDimension=DATE&startDate='+d),J('rank/cvContentPc?timeDimension=DATE&startDate='+d)]);
      const r=get(a,'refererTotal'); if(r) r.referrerDomain.forEach((n,k)=>{ if(n) (ref[n]=ref[n]||{})[d]=r.cv[k]; });
      const s=get(b,'refererSearch'); if(s) s.searchQuery.forEach((n,k)=>{ if(n) (q[n]=q[n]||{})[d]=s.cv[k]; });
      const t=get(c,'rankCv'); if(t) t.title.forEach((n,k)=>{ if(!n) return; const id=t.uri[k].split('/').pop(); posts[id]=posts[id]||{title:n,created:t.createDate[k],d:{}}; posts[id].d[d]=t.cv[k]; });
    }));
    return {cv,posts,ref,q};
  }, [FROM, TO]);
};
// 글 목록: {id, day(발행일), title, first3(발행일 포함 첫 3일 조회, 3일이 안 지났으면 null), total(FROM~TO 합계)}. 조회 0인 글도 들어 있다.
globalThis.statReport = async (BLOG, S, FROM, TO, WEEKS) => {
  const add=(d,n)=>{ const x=new Date(d+'T00:00:00Z'); x.setUTCDate(x.getUTCDate()+n); return x.toISOString().slice(0,10); };
  const inW=(d,w)=>d>=w[0]&&d<=w[1];
  const kind=n=>/네이버 메인/.test(n)?'홈판':/검색|구글|Google|다음|Daum|Bing|빙/i.test(n)?'검색':'그 밖';
  for (const w of WEEKS) {
    const day=Object.entries(S.cv).filter(([d])=>inW(d,w)), s=day.reduce((x,[,v])=>x+v,0), k={};
    for (const [name,o] of Object.entries(S.ref)) for (const [d,v] of Object.entries(o)) if(inW(d,w)) k[kind(name)]=(k[kind(name)]||0)+v;
    const T=Object.values(k).reduce((a,b)=>a+b,0)||1;
    console.log(w.join('~'), day.length+'일', '하루 평균', (s/day.length).toFixed(1), '유입', Object.entries(k).map(([a,b])=>a+' '+Math.round(b/T*100)+'%').join(' · '));
  }
  const out=[];
  for (let p=1;p<=6;p++) {
    const t=await (await fetch('https://blog.naver.com/PostTitleListAsync.naver?blogId='+BLOG+'&viewdate=&currentPage='+p+'&categoryNo=0&parentCategoryNo=0&countPerPage=30')).text();
    for (const m of t.matchAll(/"logNo":"(\d+)","title":"([^"]*)"[\s\S]*?"addDate":"([^"]*)"/g)) {
      const dm=m[3].match(/(\d{4})\. ?(\d{1,2})\. ?(\d{1,2})/); if(!dm) continue;              // '2시간 전'처럼 오늘 쓴 글은 뺀다
      const day=dm[1]+'-'+dm[2].padStart(2,'0')+'-'+dm[3].padStart(2,'0'); if(day<FROM||day>TO||out.some(o=>o.id===m[1])) continue;
      const v=(S.posts[m[1]]||{d:{}}).d, f=[0,1,2].map(n=>add(day,n));
      out.push({id:m[1], day, title:decodeURIComponent(m[2].replace(/\+/g,' ')), first3: f[2]<=TO ? f.reduce((a,d)=>a+(v[d]||0),0) : null, total:Object.values(v).reduce((a,b)=>a+b,0)});
    }
  }
  return out;
};
// 매일 점검용(가벼움): 끝 날짜까지 15일치 방문자(uv)·조회(cv)와, 그날 많이 본 글 3개·검색어 5개. 로그인 화면이면 'login'
//   const D = await visitDaily('sch733','2026-12-23');  // {uv:{날짜:수}, cv:{날짜:수}, top:[[조회,제목,번호]], q:[[검색어,수]]}
globalThis.visitDaily = async (BLOG, DAY) => {
  await openTab('https://blog.stat.naver.com/blog/user/referer/total?blogId='+BLOG+'&isIE8=false'); await sleep(4000);
  if (/nidlogin/.test(page.url())) return 'login';
  return await page.evaluate(async (day) => {
    const J=async p=>{ for(let k=0;k<3;k++){ try{ const r=await fetch('/api/blog/'+p+'?timeDimension=DATE&startDate='+day+'&exclude=&_='+Date.now(),{credentials:'include'}); return await r.json(); }catch(e){ await new Promise(r=>setTimeout(r,500)); } } return {}; };
    const get=(j,id)=>{ const d=((j.result||{}).statDataList||[]).find(x=>x.dataId===id); return d&&d.data&&d.data.rows; };
    const o={uv:{},cv:{},top:[],q:[]};
    for (const k of ['uv','cv']) { const v=get(await J('visit/'+k),k); if(v) v.date.forEach((d,i)=>{ o[k][d]=v.total[i]; }); }
    const t=get(await J('rank/cvContentPc'),'rankCv'); if(t) o.top=t.title.map((n,i)=>[t.cv[i],n,String(t.uri[i]).split('/').pop()]).filter(x=>x[1]).sort((a,b)=>b[0]-a[0]).slice(0,3);
    const s=get(await J('user/referer/search'),'refererSearch'); if(s) o.q=s.searchQuery.map((n,i)=>[n,s.cv[i]]).filter(x=>x[0]).slice(0,5);
    return o;
  }, DAY);
};
// 매주 재방문(보기만): MON = 그 주 월요일. 끝난 주만 잰다. 이웃 수는 지난 주 값이 없어서 지금 값이다. 로그인 화면이면 'login'
//   const W = await weekLoyal('sch733','2026-12-21');  // {revisit:0.82(%), sec:112(초), buddy:이웃 수}  못 잰 칸은 null
globalThis.weekLoyal = async (BLOG, MON) => {
  await openTab('https://blog.stat.naver.com/blog/visit/cv?blogId='+BLOG+'&isIE8=false'); await sleep(4000);
  if (/nidlogin/.test(page.url())) return 'login';
  const o = await page.evaluate(async (mon) => {
    const one=async (p,id,col)=>{ for(let k=0;k<3;k++){ try{ const j=await (await fetch('/api/blog/'+p+'?timeDimension=WEEK&startDate='+mon+'&exclude=&_='+Date.now(),{credentials:'include'})).json();
      const r=j.result.statDataList.find(x=>x.dataId===id).data.rows, i=r.date.indexOf(mon); return i<0?null:r[col][i]; }catch(e){ await new Promise(r=>setTimeout(r,500)); } } return null; };
    return {revisit:await one('visit/revisit','revisit','total_p'), sec:await one('visit/averageDuration','averageDuration','total')};
  }, MON);
  await page.goto('https://m.blog.naver.com/'+BLOG); await sleep(2500);
  o.buddy = await page.evaluate(async b=>{ try{ return (await (await fetch('/api/blogs/'+b)).json()).result.subscriberCount ?? null; }catch(e){ return null; } }, BLOG);
  if (o.revisit!=null) o.revisit=Math.round(o.revisit*100)/100; if (o.sec!=null) o.sec=Math.round(o.sec);
  return o;
};
// 터진 글 찾기(보기만, 하루 한 번). 끝 날짜까지 21일치를 읽어 '그 블로그 보통 글의 몇 배'로 고른다. 로그인 화면이면 'login'
//   const P = await popFind('sch733','2027-01-01');
//   P.base = 보통 글의 첫 사흘 조회(가운데 값, 사흘이 지난 글만) · P.baseSum = 보통 글의 21일 합계 · P.n = 그때 센 글 수 · P.words = 최근 14일 들어온 검색어 20개
//   P.hot  = 크게 터진 글: 첫 사흘이나 최근 이틀 조회가 보통의 5배 이상이고 50회 이상, 또는 21일 합계가 보통 합계의 5배 이상이고 100회 이상
//   P.near = 조짐이 보이는 글: 보통의 3배 이상이고 12회 이상
//   글마다 {id, day, title, f3:첫 사흘, two:최근 이틀, total:21일 합계, x:보통의 몇 배, from:{홈판,검색,그밖}(가장 많이 본 이틀의 %)}
globalThis.popFind = async (BLOG, TO, DAYS=21) => {
  const add=(d,n)=>{ const x=new Date(d+'T00:00:00Z'); x.setUTCDate(x.getUTCDate()+n); return x.toISOString().slice(0,10); };
  const S = await statAll(BLOG, add(TO,1-DAYS), TO); if (S==='login') return S;
  const all = Object.entries(S.posts).map(([id,p])=>{
    const m=String(p.created).match(/(\d{4})\. ?(\d{1,2})\. ?(\d{1,2})/); if(!m) return null;
    const day=m[1]+'-'+m[2].padStart(2,'0')+'-'+m[3].padStart(2,'0'), on=k=>p.d[k]||0;
    return {id, day, title:p.title, f3:on(day)+on(add(day,1))+on(add(day,2)), two:on(TO)+on(add(TO,-1)), total:Object.values(p.d).reduce((a,b)=>a+b,0), best:Object.entries(p.d).sort((a,b)=>b[1]-a[1]).slice(0,2).map(x=>x[0])};
  }).filter(Boolean);
  const old = all.filter(p=>p.day>=add(TO,1-DAYS) && add(p.day,2)<=TO), n=old.length;
  const mid = k=>{ const a=old.map(p=>p[k]).sort((a,b)=>a-b); return n ? (n%2 ? a[(n-1)/2] : (a[n/2-1]+a[n/2])/2) : 0; };
  const base = mid('f3'), baseSum = mid('total'), r=(a,b)=>Math.round(a/Math.max(b,1)*10)/10;
  for (const p of all) p.x = Math.max(r(Math.max(p.f3,p.two),base), r(p.total,baseSum));
  const big=p=>Math.max(p.f3,p.two), sort=(a,b)=>big(b)-big(a);
  const hot=all.filter(p=>(r(big(p),base)>=5&&big(p)>=50)||(r(p.total,baseSum)>=5&&p.total>=100)).sort((a,b)=>b.total-a.total), near=all.filter(p=>!hot.includes(p)&&r(big(p),base)>=3&&big(p)>=12).sort(sort).slice(0,8);
  const from = await page.evaluate(async list=>{
    const kind=n=>/네이버 메인/.test(n)?'홈판':/검색|구글|Google|다음|Daum|Bing|빙/i.test(n)?'검색':'그밖', out={};
    for (const [id,days] of list) { const k={홈판:0,검색:0,그밖:0};
      for (const d of days) { try { const j=await (await fetch('/api/blog/article/referer/total?timeDimension=DATE&startDate='+d+'&contentId='+id+'&exclude=&_='+Date.now(),{credentials:'include'})).json();
        const r=(j.result.statDataList.find(x=>x.dataId==='refererTotal').data||{}).rows; if(r) r.referrerDomain.forEach((name,i)=>{ if(name) k[kind(name)]+=r.cv[i]; }); } catch(e) {} }
      const t=k.홈판+k.검색+k.그밖; out[id]=t?{홈판:Math.round(k.홈판/t*100),검색:Math.round(k.검색/t*100),그밖:Math.round(k.그밖/t*100)}:null; }
    return out; }, [...hot,...near].map(p=>[p.id,p.best]));
  for (const p of all) { p.from=from[p.id]; delete p.best; }
  const since=add(TO,-13), words=Object.entries(S.q).map(([w,o])=>[w,Object.entries(o).reduce((a,[d,v])=>a+(d>=since?v:0),0)]).filter(x=>x[0]!=='기타'&&x[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,20);
  return {base, baseSum, n, hot, near, words};
};
console.log('blog_stats ok');
