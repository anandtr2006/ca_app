/* ---------- Today: the study command centre (v3.0) ----------
   Top: exam countdown (Settings), retention (answers right 7+ days after first meeting the item), study time today and
   the streak. Then today's plan with one "Start recommended session" button (38-plan.js), mastery by paper, and below
   the older panels: target, time on the app, extras, flashcards, continue reading, weakest concepts. */
const PAPERS={P1:"Advanced Accounting",P2:"Corporate and Other Laws",P3:"Taxation",P4:"Cost and Management Accounting",P5:"Auditing and Ethics",P6:"FM and SM"};
const grpPapers=()=>S.cfg.grp===2?["P4","P5","P6"]:["P1","P2","P3"];
function todayView(){
  const v=document.getElementById("v-today"),t=today();
  const left=Math.max(0,Math.round((new Date(EXAM+"T00:00:00")-new Date(t+"T00:00:00"))/864e5));
  let streak=0;for(let d=t;S.act.includes(d);d=addDays(d,-1))streak++;if(!streak&&S.act.includes(addDays(t,-1)))for(let d=addDays(t,-1);S.act.includes(d);d=addDays(d,-1))streak++;
  const ret=retention(),mins=(()=>{try{return Math.round(useNow().today/60)}catch(e){return 0}})();
  const weak=concepts().map(c=>({...c,m:mastery(c.day,c.id)})).filter(c=>c.m.lv>=1&&c.m.lv<=2&&c.m.acc!==null).sort((a,b)=>a.m.acc-b.m.acc).slice(0,6);
  const lastSec=S.last&&sec(S.last.day,S.last.id);
  const wd=new Date(t+"T00:00:00").toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long"});
  v.innerHTML=`<div class="cc-h"><small>${wd} · ${examName()}</small><div class="cc-big">${left} days</div><p>to the exam on ${dmy(EXAM)} · <a href="#settings" style="color:#fff">change</a></p>
  <div class="cc-st"><div><b>${ret===null?"–":ret+"%"}</b><span>Retention</span></div><div><b>${mins<60?mins+"m":Math.floor(mins/60)+"h "+mins%60+"m"}</b><span>Study today</span></div><div><b>${streak}</b><span>Day streak</span></div></div></div>
  ${planHtml()}
  <div class="panel"><h3>Subject mastery</h3>${grpPapers().map(p=>{const cs=concepts((d,k)=>dayPaper(k)===p),m=masteryPct(cs);return `<div class="mbar"><span>${PAPERS[p]}</span><span class="mtr"><i style="width:${m}%"></i></span><b>${m}%</b></div>`}).join("")}
  <div class="row" style="margin-top:6px"><a class="lnk" href="#progress">Syllabus and analytics ›</a></div></div>
  ${tgTodayPanel()}<button class="panel use-tp" id="usePan" type="button"><b>Time on the app today · <span data-u="day">0 min</span></b><span>This sitting <span data-u="ses">0 min</span> · a notice every 15 minutes · daily record ›</span></button>
  ${EXTRAS.length?`<div class="panel"><h3>Extras</h3><div class="tiles">${EXTRAS.map(x=>{const s=xStatus(x.id);return `<button class="tile xi ${s.done?"dn":""}" data-x="${x.id}" style="${cv(s.done?"green":(EXTRAS.find(e=>e.id===x.id)||{}).pick?"teal":"amber")}"><b>${x.title}</b><span>${s.txt}</span></button>`}).join("")}</div></div>`:""}
  ${weak.length?`<div class="panel"><h3>Weakest concepts</h3><div class="tiles">${weak.map(c=>`<button class="tile" data-d="${c.day}" data-id="${c.id}" style="${cv(c.n.c||"red")}"><b>${c.n.badge||c.n.name}</b><span>Day ${c.day} · ${MLV[c.m.lv]} · ${Math.round(c.m.acc*100)}%</span></button>`).join("")}</div></div>`:""}
  <div class="panel"><h3>Flashcards and reading</h3><p class="sub">New flashcards, ${S.cfg.newCap} at a time. Each card enters your review schedule once you rate it.</p>
  <div class="row">${KEYS.map(k=>`<button data-learn="${k}" ${newCount(k)?"":"disabled"}>Day ${k} · ${newCount(k)} new</button>`).join("")}</div>
  ${lastSec?`<p class="sub" style="margin-top:10px">Continue where you stopped:</p><button class="tile" id="goLast" style="${cv(lastSec.c)}"><b>${lastSec.badge||lastSec.name}</b><span>Day ${S.last.day} · ${lastSec.name}</span></button>`:""}</div>`;
  planWire(v);
  v.querySelectorAll("[data-learn]").forEach(b=>b.onclick=()=>{const k=b.dataset.learn;startReview(DAYS[k].flash.map((f,i)=>`f|${k}|${i}`).filter(x=>!S.srs[x]).slice(0,S.cfg.newCap),`Day ${k} · new flashcards`);location.hash="review"});
  v.querySelector("#goLast")?.addEventListener("click",()=>openCard(S.last.day,S.last.id));
  v.querySelectorAll("[data-x]").forEach(b=>b.onclick=()=>location.hash="x-"+b.dataset.x);
  v.querySelectorAll("[data-id]").forEach(b=>b.onclick=()=>openCard(b.dataset.d,b.dataset.id));
  try{usePaint()}catch(e){}
}

function dayProg(day){const d=DAYS[day];if(!d)return null;
  const cs=d.notes.filter(n=>!n.div&&n.id),c={g:0,p:0,u:0};cs.forEach(n=>{const l=level(day,n.id);if(l==="g")c.g++;else if(l)c.p++;else c.u++});
  const sets=[["prac","Practice questions"],["curve","Curveball"]].filter(([k])=>d.sets[k]).map(([k,nm])=>{const q=d.sets[k].q,o={k,nm,n:q.length,ok:0,no:0};q.forEach((x,i)=>{const v=S.qr[day+"|"+k+"|"+i];if(v===1)o.ok++;else if(v===0)o.no++});return o});
  const tot=cs.length+sets.reduce((a,o)=>a+o.n,0),done=c.g+sets.reduce((a,o)=>a+o.ok,0),part=c.p+sets.reduce((a,o)=>a+o.no,0);
  return {c,cn:cs.length,sets,tot,done,part,pct:tot?Math.round(done*100/tot):0}}
function progHtml(day){const p=dayProg(day);if(!p)return "";const w=x=>(p.tot?x*100/p.tot:0).toFixed(1)+"%";
  return `<div class="dprog" id="dprog"><div class="dprog-h"><b>${p.pct}%</b><span>of Day ${day} done<br><small>${p.done} of ${p.tot} items complete</small></span></div>
  <div class="dprog-bar"><i class="g" style="width:${w(p.done)}"></i><i class="a" style="width:${w(p.part)}"></i></div>${tgNoteBtn(day)}
</div>`}
function updProg(){const e=document.getElementById("dprog");if(e)e.outerHTML=progHtml(S.day)}
