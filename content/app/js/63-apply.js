/* ---------- Exercises (#apply, v3.0): beyond MCQs ----------
   The day's "apply" set holds four kinds of exercise (FORMAT.md, section 3B):
     num     type the figure; right within the tolerance (default ₹1 or 0.1%); the working shows after
     je      build the journal entry: pick the debit and the credit account and type the amount for each line
     desc    write the answer in your own words, then tick the points of the model answer you covered (60% = right)
     recall  answer in your head with no options, reveal, then say Knew it, Partly or Didn't know
   Each result goes into the concept's mastery (mode "a": an exercise done right counts as "can apply"). */
let AP=null;
function applyStart(day,plan){day=String(day);const s=DAYS[day]&&DAYS[day].sets.apply;AP={day,plan:!!plan,res:{}};if(s)s.q.forEach((q,i)=>{const a=S.qa[q.id];if(plan&&a&&a.length&&a[a.length-1][0]===eday())AP.res[i]={done:1,score:a[a.length-1][1]}});VIEWS.apply()}
const num=x=>{const n=parseFloat(String(x).replace(/[₹,\s]/g,""));return isFinite(n)?n:NaN};
function apItem(q,i){const r=AP.res[i]||{},k=(q.type||"recall");const head=`<div class="apk">${{num:"Numerical",je:"Journal entry",desc:"Descriptive",recall:"Recall"}[k]||k} · ${i+1}</div><div class="apq">${q.q}</div>`;
  const resBox=()=>{if(!r.done)return "";const c=r.score>=.99?"ok":r.score>=.6?"mid":"no";
    return `<div class="res ${c}"><b>${r.score>=.99?"Right":r.score>=.6?"Mostly right":"Not yet"}</b>${r.msg?` · ${r.msg}`:""}${q.x?`<div style="margin-top:6px">${q.x}</div>`:""}${q.r?`<div class="rd">Read: ${link(AP.day,q.r)}</div>`:""}</div>`};
  if(k==="num")return `<div class="ap">${head}<input type="text" inputmode="decimal" data-ai="${i}" placeholder="Your answer${q.unit?" ("+q.unit+")":""}" ${r.done?"disabled":""} value="${r.v!=null?esc(r.v):""}"><div class="row" style="margin-top:8px">${r.done?"":`<button class="pri" data-chk="${i}">Check</button>`}</div>${resBox()}</div>`;
  if(k==="je"){const n=(q.lines||[]).length,opt=sel=>`<option value="">Choose</option>${q.accts.map(a=>`<option ${a===sel?"selected":""}>${esc(a)}</option>`).join("")}`;
    return `<div class="ap">${head}<table class="je"><thead><tr><th>Debit</th><th>Credit</th><th>Amount</th></tr></thead><tbody>${Array.from({length:n},(_,j)=>{const u=(r.u||[])[j]||{};return `<tr><td><select data-jd="${i}-${j}" ${r.done?"disabled":""}>${opt(u.dr)}</select></td><td><select data-jc="${i}-${j}" ${r.done?"disabled":""}>${opt(u.cr)}</select></td><td><input type="text" inputmode="decimal" data-ja="${i}-${j}" value="${u.amt!=null?esc(u.amt):""}" ${r.done?"disabled":""}></td></tr>`}).join("")}</tbody></table>
    ${r.done?`<p class="sub" style="margin-top:6px">Correct entry: ${q.lines.map(l=>`${esc(l.dr)} Dr ${l.amt.toLocaleString("en-IN")} / To ${esc(l.cr)}`).join("; ")}</p>`:`<div class="row" style="margin-top:8px"><button class="pri" data-chk="${i}">Check</button></div>`}${resBox()}</div>`}
  if(k==="desc")return `<div class="ap">${head}<textarea data-ai="${i}" placeholder="Write your answer (optional), then tap Show the model answer" ${r.shown?"disabled":""}>${r.v?esc(r.v):""}</textarea>
    ${r.shown?`<div class="res mid" style="background:var(--bg);border-color:var(--rule)"><b>Model answer</b><div style="margin-top:6px">${q.model||""}</div></div><div class="pts"><p class="sub" style="margin:10px 0 4px">Tick each point your answer covered:</p>${(q.pts||[]).map((p,j)=>`<label><input type="checkbox" data-pt="${i}-${j}" ${(r.pt||[])[j]?"checked":""} ${r.done?"disabled":""}><span>${p}</span></label>`).join("")}</div>${r.done?"":`<div class="row"><button class="pri" data-chk="${i}">Mark it</button></div>`}`:`<div class="row" style="margin-top:8px"><button class="pri" data-show="${i}">Show the model answer</button></div>`}${resBox()}</div>`;
  return `<div class="ap">${head}${r.shown?`<div class="res" style="background:var(--bg);border:1px solid var(--rule)">${q.a}</div>${r.done?"":`<div class="row" style="margin-top:8px"><button data-rc="${i}|1">Knew it</button><button data-rc="${i}|0.5">Partly</button><button data-rc="${i}|0">Didn't know</button></div>`}`:`<div class="row"><button class="pri" data-show="${i}">Show the answer</button></div>`}${r.done?resBox():""}</div>`}
function apDone(i,score,msg,extra){const q=DAYS[AP.day].sets.apply.q[i];AP.res[i]=Object.assign(AP.res[i]||{},extra||{},{done:1,score,msg});
  logAttempt({...q,_k:"apply"},score>=.99?1:score>=.6?Math.max(.6,score):score,false,"a");if(q.r)mark(AP.day,q.r,score>=.6);touch();
  const s=DAYS[AP.day].sets.apply;if(AP.plan&&s.q.every((x,j)=>AP.res[j]&&AP.res[j].done))plMark("pr");save()}
VIEWS.apply=function(){const v=document.getElementById("v-apply");if(!AP)AP={day:S.day,res:{}};const s=DAYS[AP.day]&&DAYS[AP.day].sets.apply;
  if(!s){v.innerHTML=`<div class="panel"><h3>No exercises for Day ${AP.day} yet</h3><p class="sub">Exercises (numericals, journal entries, descriptive answers) come with the days that have them.</p><a class="lnk" href="#test">‹ Tests</a></div>`;return}
  const n=Object.values(AP.res).filter(r=>r.done).length,sc=Object.values(AP.res).filter(r=>r.done).reduce((a,r)=>a+r.score,0);
  v.innerHTML=`<div class="row" style="justify-content:space-between"><h2 style="font-size:1.2em;margin:6px 0">Day ${AP.day} · ${s.name||"Exercises"}</h2><button id="apBack">All tests</button></div>
  <p class="sub">${n} of ${s.q.length} done${n?` · ${Math.round(sc/n*100)}%`:""}. Work each one on paper first, as in the exam.</p>${s.q.map(apItem).join("")}`;
  v.querySelector("#apBack").onclick=()=>{location.hash="test"};
  const keep=fn=>{const y=scrollY;fn();VIEWS.apply();scrollTo(0,y)};
  v.querySelectorAll("[data-show]").forEach(b=>b.onclick=()=>keep(()=>{const i=+b.dataset.show,t=v.querySelector(`textarea[data-ai="${i}"]`);AP.res[i]=Object.assign(AP.res[i]||{},{shown:1,v:t?t.value:""})}));
  v.querySelectorAll("[data-rc]").forEach(b=>b.onclick=()=>keep(()=>{const[i,sc]=b.dataset.rc.split("|");apDone(+i,+sc,{1:"you knew it","0.5":"partly","0":"learn it from the card"}[sc])}));
  v.querySelectorAll("[data-chk]").forEach(b=>b.onclick=()=>keep(()=>{const i=+b.dataset.chk,q=s.q[i];
    if(q.type==="num"){const raw=v.querySelector(`[data-ai="${i}"]`).value,x=num(raw);if(isNaN(x))return;const tol=q.tol!=null?q.tol:Math.max(1,Math.abs(q.ans)*.001),ok=Math.abs(x-q.ans)<=tol;
      apDone(i,ok?1:0,ok?"":`the answer is ${(+q.ans).toLocaleString("en-IN")}${q.unit?" "+q.unit:""}`,{v:raw})}
    else if(q.type==="je"){const u=q.lines.map((_,j)=>({dr:v.querySelector(`[data-jd="${i}-${j}"]`).value,cr:v.querySelector(`[data-jc="${i}-${j}"]`).value,amt:v.querySelector(`[data-ja="${i}-${j}"]`).value}));
      const left=q.lines.slice();let hit=0;u.forEach(x=>{const k=left.findIndex(l=>l.dr===x.dr&&l.cr===x.cr&&Math.abs(num(x.amt)-l.amt)<=1);if(k>=0){hit++;left.splice(k,1)}});
      apDone(i,hit/q.lines.length,`${hit} of ${q.lines.length} lines right`,{u})}
    else if(q.type==="desc"){const pt=(q.pts||[]).map((_,j)=>v.querySelector(`[data-pt="${i}-${j}"]`).checked),c=pt.filter(Boolean).length,t=pt.length||1;
      apDone(i,c/t,`${c} of ${pt.length} points covered`,{pt})}}));
};
