/* ---------- Progress tab (v3.0) ----------
   Three views, picked by the buttons at the top:
     Coverage   each paper of the group, then each day (chapter) under it: how many concepts sit at each mastery
                level, and every concept with its level chip (tap to open the card). Concepts not studied, weak
                (Exposed or Understood) and due for a check (answered before, now under 60%) are counted.
     Analytics  first-attempt accuracy, guessing rate, 7-day retention, study time (last 7 days, from "ca-use-v1"),
                answers per day for the last 7 days, the weekly retention trend (8 weeks) and why answers went wrong.
     Tests      the custom timed tests kept in S.ct, and a link to the retention papers and the mistakes map (#map). */
let PG="cov";
function pgUse(){try{return (JSON.parse(localStorage.getItem("ca-use-v1"))||{}).d||{}}catch(e){return {}}}
function pgStats(){const now=eday();let first=0,firstR=0,n=0,g=0;const perDay={},wk=Array.from({length:8},()=>({n:0,r:0}));
  Object.values(S.qa).forEach(a=>{if(!a.length)return;first++;if(a[0][1]>=1&&!a[0][2])firstR++;const f=a[0][0];
    a.forEach(([d,ok,gs])=>{n++;if(gs)g++;if(now-d<7)perDay[d]=(perDay[d]||0)+1;
      const w=Math.floor((now-d)/7);if(w<8&&d-f>=7){wk[w].n++;if(ok>=1&&!gs)wk[w].r++}})});
  return {first,fa:first?Math.round(firstR/first*100):null,n,gr:n?Math.round(g/n*100):null,perDay,wk:wk.reverse()}}
const pct=x=>x==null?"—":x+"%";
function pgCov(){return grpPapers().map((p,pi)=>{const days=KEYS.filter(k=>dayPaper(k)===p);
  const cs=concepts((d,k)=>dayPaper(k)===p),lv=[0,0,0,0,0,0];let due=0;
  cs.forEach(c=>{const m=mastery(c.day,c.id);lv[m.lv]++;if(m.acc!=null&&m.acc<.6)due++});
  return `<details class="panel syl" ${pi===0?"open":""}><summary><b style="flex:1">${p} · ${PAPERS[p]}</b><span>${masteryPct(cs)}%</span></summary>
  ${cs.length?`<div class="mspec">${MLV.map((l,i)=>`<div><b class="mlv l${i}" style="border:0;font-size:1.4em;padding:0">${lv[i]}</b>${l}</div>`).join("")}</div>
  <p class="sub" style="margin:4px 0">${lv[0]} not studied · ${lv[1]+lv[2]} weak · ${due} due for a check</p>`:`<p class="sub">No days of this paper yet. They come with the daily plan.</p>`}
  ${days.map(k=>{const d=DAYS[k],dc=concepts((x,kk)=>kk===k);return `<details><summary><span style="flex:1">Day ${k} · ${(d.title||"").replace(/^Day\s*\d+\s*·\s*(P\d\s*·\s*)?/,"")}</span><span>${masteryPct(dc)}%</span></summary>
    <div class="chp">${dc.map(c=>`<button class="lnk" data-go="${k}|${c.id}">${mchip(k,c.id)} ${c.n.badge?esc(c.n.badge)+" · ":""}${c.n.name}</button>`).join("")}</div></details>`}).join("")}</details>`}).join("")}
function pgAna(){const s=pgStats(),r=retention(),U=pgUse(),ws=whySplit(),now=eday();
  const days=Array.from({length:7},(_,i)=>addDays(today(),i-6)),mins=days.reduce((a,d)=>a+((U[d]||{}).s||0),0)/60;
  const ans=Array.from({length:7},(_,i)=>s.perDay[now-6+i]||0),mx=Math.max(1,...ans);
  const wr=s.wk.map(w=>w.n?Math.round(w.r/w.n*100):null);
  return `<div class="kpi"><div><small>First-attempt accuracy</small><b>${pct(s.fa)}</b><span>${s.first} questions met</span></div>
  <div><small>Guessing rate</small><b>${pct(s.gr)}</b><span>of ${s.n} answers</span></div>
  <div><small>7-day retention</small><b>${pct(r)}</b><span>right on items met a week or more before</span></div>
  <div><small>Study time, 7 days</small><b>${Math.round(mins)} min</b><span>${Math.round(mins/7)} min a day</span></div></div>
  <div class="panel"><h3>Answers each day</h3><div class="wk">${ans.map(n=>`<div style="height:${Math.round(n/mx*100)}%"><span>${n||""}</span></div>`).join("")}</div>
  <div class="wkl">${days.map(d=>`<span>${["Su","Mo","Tu","We","Th","Fr","Sa"][new Date(d+"T00:00:00").getDay()]}</span>`).join("")}</div></div>
  <div class="panel"><h3>Retention, week by week</h3><p class="sub">Share right on items first met a week or more earlier. Oldest week on the left.</p>
  <div class="wk">${wr.map(x=>`<div style="height:${x==null?0:x}%;${x==null?"background:var(--rule)":""}"><span>${x==null?"":x+"%"}</span></div>`).join("")}</div>
  <div class="wkl">${wr.map((_,i)=>`<span>${i===7?"now":"−"+(7-i)+"w"}</span>`).join("")}</div></div>
  <div class="panel"><h3>Why answers went wrong</h3>${ws.n?WHY.map(([k,t])=>{const c=ws.c[k]||0,p=Math.round(c/ws.n*100);return `<div class="mbar"><span>${t}</span><span class="mtr"><i style="width:${p}%"></i></span><b>${c}</b></div>`}).join("")+
    `<p class="sub">Most often: “${WHY.find(w=>w[0]===Object.entries(ws.c).sort((a,b)=>b[1]-a[1])[0][0])[1]}”. ${WHYFIX[Object.entries(ws.c).sort((a,b)=>b[1]-a[1])[0][0]]}</p>`
    :`<p class="sub">After a wrong answer, tap a reason under it. The split shows here.</p>`}</div>`}
function pgTests(){const ct=(S.ct||[]).slice().reverse();
  return `<div class="panel"><h3>Custom timed tests</h3>${ct.length?`<div class="scroll"><table class="stack"><thead><tr><th>Date</th><th>Test</th><th>Score</th></tr></thead><tbody>${ct.map(t=>`<tr><td data-l="Date">${t.d}</td><td data-l="Test">${esc(t.name||"")}</td><td data-l="Score">${(+t.pct||0).toFixed(1)}% · ${(+t.marks||0).toFixed(1)}/${t.max} · ${t.guess||0} guessed</td></tr>`).join("")}</tbody></table></div>`
    :`<p class="sub">None yet. Tests > Build a test > Timed exam.</p>`}</div>
  <div class="panel"><h3>Retention papers and mistakes</h3><p class="sub">Every retention paper with its matrix, and every question you missed with where to read it.</p><a class="lnk" href="#map">Open papers and mistakes ›</a></div>`}
VIEWS.progress=function(){const v=document.getElementById("v-progress");
  v.innerHTML=`<h2 style="font-size:1.2em;margin:6px 0">Progress</h2><div class="ptabs">${[["cov","Coverage"],["ana","Analytics"],["tst","Tests"]].map(([k,l])=>`<button data-pg="${k}" class="${PG===k?"on":""}">${l}</button>`).join("")}</div>
  ${PG==="cov"?`<p class="sub">Mastery of every concept, paper by paper and day by day. Tap a concept to open its card.</p>${pgCov()}`:PG==="ana"?pgAna():pgTests()}`;
  v.querySelectorAll("[data-pg]").forEach(b=>b.onclick=()=>{PG=b.dataset.pg;VIEWS.progress()})};
