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
console.log('blog_stats ok');
