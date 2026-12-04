/* 1.30.1 TARGET TAB RULE and TARGET REMINDER RULE (Anand, 01-12-2026): "I want to complete all the entire notes till day 29
   in 7 days from now … I have completed till day 10. Can the app give me notifications stating that days this and this are
   pending at regular intervals, every 2 or 3 hours per day, stating that your today's targets are days 11, 12, 13 and 14 …
   within the menu bar at the bottom, can I have a pendency button, or rather a target button, which can show me how lagging
   I am in the overall scheme of things."
   - Plan (S.tgt.plan, date -> days): 01-12 Days 11–14, 02-12 15–17, 03-12 18–20, 04-12 21–23, 05-12 24–25, 06-12 26–27,
     07-12 28–29 (19 days in 7). Days 1–10 start as completed. "Change the plan" re-spreads the pending days from today.
   - A day counts as completed when he marks it (Target tab or the Notes tab progress box) or when all its items are done (100%).
   - Behind = planned days before today not completed; ahead = days completed before their planned date.
   - Reminders: tgPush() hands Android (Reminder.java) the times (every 2, 2½ or 3 hours between a first and a last time) and
     the text for each date up to the exam; a date with nothing pending gets no reminder. Pushed on start, on every tab change
     and on every change of plan, completion or settings. */
/* 1.30.2 (Anand, 01-12-2026: "I am still on day 10 today. Rework"): plan Days 10–29 (20 days) in 7 days; Days 1–9 seeded done.
   TG_V: a stored plan of an older version is replaced and the old seed mark on Day 10 is removed; his own marks stay. */
/* 1.30.3 AUTO TARGET RULE (Anand, 01-12-2026: "Based on the progress in the app itself, can it auto check the progress instead of me
   marking it?"): no Mark done buttons. A plan day is completed when every concept card of that day is green (all its card
   questions answered right, the same green dot the Notes tab shows). Part progress = green cards / all cards, so the Target tab
   and the reminders show e.g. "Day 10 · 15/30 cards green" and today's progress in days. TG_V 3 drops manual marks from Day 10 on;
   only the Days 1–9 seed stays. */
const TG_V=3;
const TG_PLAN=(()=>{const o={};Object.keys(DAYS).forEach(k=>{const m=String(DAYS[k].meta||"").match(/(\d\d)-(\d\d)-(\d{4})/);if(m){const dt=m[3]+"-"+m[2]+"-"+m[1];(o[dt]=o[dt]||[]).push(+k)}});return o})();
const TG_SIG=JSON.stringify(TG_PLAN);
const TG_WD=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const tgW=s=>TG_WD[new Date(s+"T00:00:00").getDay()];
const tgDt=s=>tgW(s)+" "+dmy(s);
const tgHm=m=>String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0");
function tg(){if(!S.tgt||!S.tgt.plan){S.tgt={v:TG_V,plan:JSON.parse(TG_SIG),done:{},rem:{on:true,ev:150,a:480,b:1290}};save()}
  if(S.tgt.v!==TG_V||JSON.stringify(S.tgt.plan)!==TG_SIG){S.tgt.v=TG_V;S.tgt.plan=JSON.parse(TG_SIG);S.tgt.done=S.tgt.done||{};save()}
  S.tgt.rem=S.tgt.rem||{on:true,ev:150,a:480,b:1290};S.tgt.done=S.tgt.done||{};return S.tgt}
function tgCg(d){const p=dayProg(d);return p?{g:p.c.g,n:p.cn}:{g:0,n:0}}
function tgAuto(d){const c=tgCg(d);return c.n>0&&c.g===c.n}
function tgDoneSet(){const t=tg(),o=new Set();KEYS.forEach(k=>{if(t.done[k]||tgAuto(k))o.add(+k)});return o}
function tgDays(){const t=tg(),o=[];Object.keys(t.plan).sort().forEach(dt=>t.plan[dt].forEach(d=>o.push({d:+d,dt})));return o.sort((a,b)=>a.d-b.d)}
function tgStat(x,DN){x=x||today();DN=DN||tgDoneSet();const L=tgDays(),dates=Object.keys(tg().plan).sort();
  return {x,L,DN,done:L.filter(o=>DN.has(o.d)),pend:L.filter(o=>o.dt<=x&&!DN.has(o.d)),carry:L.filter(o=>o.dt<x&&!DN.has(o.d)),
    todays:L.filter(o=>o.dt===x),ahead:L.filter(o=>o.dt>x&&DN.has(o.d)).length,due:L.filter(o=>o.dt<=x).length,first:dates[0],end:dates[dates.length-1]}}
const tgShort=d=>{const k=DAYS[d];return k?String(k.title||"").replace(/^Day \d+\s*·\s*/,""):""};
const tgList=a=>(a.length>1?"Days ":"Day ")+a.map(o=>o.d).join(", ");
/* Text of the reminder for date x (null = nothing pending, no reminder). */
function tgMsg(x,DN){const s=tgStat(x,DN);if(!s.pend.length)return null;
  const tp=s.todays.filter(o=>!DN.has(o.d)),td=s.todays.filter(o=>DN.has(o.d)),b=[];
  const t=s.todays.length?`Today's target: ${tgList(s.todays)}`:`Catch-up: ${tgList(s.pend)} pending`;
  if(s.todays.length)b.push(tp.length?`Pending: ${tgList(tp)}${td.length?` · done: ${td.map(o=>o.d).join(", ")}`:""}`:"Today's days are done.");
  if(s.carry.length)b.push(`Carried over: ${tgList(s.carry)}`);
  s.pend.slice(0,5).forEach(o=>{const n=tgShort(o.d),c=tgCg(o.d);b.push(`Day ${o.d}${n?" · "+(n.length>40?n.slice(0,38)+"…":n):""} · ${c.g}/${c.n} cards green`)});
  b.push(`${s.done.length} of ${s.L.length} plan days done · ${s.carry.length?s.carry.length+" behind · ":""}finish by ${tgDt(s.end)}`);
  return {t,b:b.join("\n")}}
function tgSlots(){const r=tg().rem,o=[];for(let m=+r.a;m<=+r.b&&o.length<12;m+=+r.ev)o.push(m);return o}
let tgT=0;
function tgPush(){clearTimeout(tgT);tgT=setTimeout(()=>{try{tgPill();if(!(window.Android&&Android.setReminders))return;const DN=tgDoneSet(),msgs={};
  for(let x=today(),i=0;i<45&&x<=EXAM;i++,x=addDays(x,1)){const m=tgMsg(x,DN);if(m)msgs[x]=m}
  Android.setReminders(JSON.stringify({on:!!tg().rem.on,slots:tgSlots(),msgs}))}catch(e){}},250)}
function tgPill(){const e=document.getElementById("tgPill");if(!e)return;const n=tgStat(today()).pend.length;e.hidden=!n;e.textContent=n}
function tgOpen(d){d=String(d);if(!DAYS[d])return;if(String(S.day)!==d){S.day=d;save();head();notes()}location.hash="notes"}
/* "Change the plan": completed days keep their dates; pending days in from..to are spread from today to the finish date,
   the extra days going to the first dates. */
function tgReplan(to,end){const t=tg(),x=today(),DN=tgDoneSet(),old=tgDays(),from=old.length?old[0].d:11;if(end<x)return "The finish date is before today.";
  const plan={};old.forEach(o=>{if(DN.has(o.d)&&o.d<=to)(plan[o.dt]=plan[o.dt]||[]).push(o.d)});
  const pend=[];for(let d=from;d<=to;d++)if(DAYS[d]&&!DN.has(d))pend.push(d);
  const dates=[];for(let y=x;y<=end;y=addDays(y,1))dates.push(y);const k=dates.length,base=Math.floor(pend.length/k),ex=pend.length%k;let i=0;
  dates.forEach((dt,j)=>{const n=base+(j<ex?1:0);for(let c=0;c<n;c++)(plan[dt]=plan[dt]||[]).push(pend[i++])});
  Object.keys(plan).forEach(k2=>plan[k2].sort((a,b)=>a-b));t.plan=plan;save();tgPush();return ""}
function tgRow(d,DN,dt,x){const p=dayProg(d)||{pct:0,c:{g:0},cn:0},N=(DAYS[d].notes||[]).filter(n=>!n.div),rd=N.filter(n=>S.read[d+"|"+n.id]).length,dn=DN.has(+d),g=p.c.g,n=p.cn||1;
  const st=dn?"done":dt&&dt<x?"late":dt===x?"now":"later",lab={done:"Completed",late:"Overdue",now:"Today",later:dt?"Planned":"Not in plan"}[st];
  return `<div class="tg-r ${st}"><button class="tg-d" data-od="${d}"><b>Day ${d}<em>${lab}${st==="late"?" · was "+tgDt(dt).slice(0,9):""}</em></b><span>${tgShort(d)}</span><small><i style="width:${Math.round(g*100/n)}%"></i></small><small class="tg-n"><strong>${g}/${p.cn} cards green</strong> · ${rd} opened · ${p.pct}% of all items</small></button></div>`}
let tgArm=0;
function targetView(){const v=document.getElementById("v-target");if(!v)return;const x=today(),DN=tgDoneSet(),s=tgStat(x,DN),t=tg();
  if(!s.L.length){v.innerHTML=`<div class="panel"><h3>No plan</h3><p class="sub">Use "Change the plan" below.</p></div>`+tgPlanForm(s);tgBind(v);return}
  const net=s.carry.length-s.ahead,rest=s.L.length-s.done.length,left=Math.max(0,Math.round((new Date(s.end+"T00:00:00")-new Date(x+"T00:00:00"))/864e5)+1);
  const pace=rest?(left?(rest/left).toFixed(1).replace(/\.0$/,""):"–"):"0";
  const big=net>0?net:net<0?"+"+(-net):"✓",lbl=net>0?`day${net>1?"s":""} behind the plan`:net<0?`day${-net>1?"s":""} ahead of the plan`:"On the plan";
  const today1=s.todays.concat(s.carry).sort((a,b)=>a.d-b.d);
  const frac=a=>a.reduce((z,o)=>{const c=tgCg(o.d);return z+(c.n?c.g/c.n:0)},0),fT=frac(today1),fA=frac(s.L);
  const dates=Object.keys(t.plan).sort(),maxD=Math.max(...s.L.map(o=>o.d)),extra=KEYS.filter(k=>+k>maxD),early=KEYS.filter(k=>+k<s.L[0].d&&!DN.has(+k));
  const hasA=!!(window.Android&&Android.setReminders),st=hasA&&Android.notifyState?Android.notifyState():"";
  const opt=(a,cur,f)=>a.map(m=>`<option value="${m}" ${+cur===m?"selected":""}>${f(m)}</option>`).join("");
  v.innerHTML=`<div class="hero tg-hero ${net>0?"bad":"ok"}"><div class="big">${big}</div><h2 style="font-size:1.15em">${lbl}</h2>
    <p>${s.done.length} of ${s.L.length} days done (${fA.toFixed(1)} counting part-done days) · Days ${s.L[0].d}–${maxD} by ${tgDt(s.end)}</p></div>
  <div class="tg-st"><div><b>${s.todays.length?s.todays.map(o=>o.d).join(", "):"–"}</b><span>today's target</span></div><div><b>${s.pend.length}</b><span>pending now</span></div><div><b>${left}</b><span>plan days left</span></div><div><b>${pace}</b><span>days a day needed</span></div></div>
  <div class="panel"><h3>Today · ${tgDt(x)}</h3>${today1.length?`<p class="tg-pg"><b>${fT.toFixed(1)}</b> of ${today1.length} days' cards done today</p><p class="sub">${s.pend.length?`Pending: ${tgList(s.pend)}.`:"All of today's days are done."}${s.carry.length?` Carried over: ${tgList(s.carry)}.`:""}</p>${today1.map(o=>tgRow(o.d,DN,o.dt,x)).join("")}`:`<p class="sub">${x<s.first?`The plan starts on ${tgDt(s.first)}.`:"Nothing planned for today."}${s.pend.length?` Pending: ${tgList(s.pend)}.`:""}</p>`}</div>
  <div class="panel"><h3>Plan against progress</h3><div class="tg-m"><span>Planned by the end of today</span><b>${s.due} of ${s.L.length}</b><div class="meter tg-pl"><i style="width:${s.due/s.L.length*100}%"></i></div>
    <span>Completed</span><b>${s.done.length} of ${s.L.length}</b><div class="meter"><i style="width:${s.done.length/s.L.length*100}%;background:var(--green)"></i></div></div>
    <div class="tg-cal">${dates.map(dt=>`<div class="${dt===x?"now":""}"><b>${tgW(dt)}<br>${dt.slice(8)}-${dt.slice(5,7)}</b>${t.plan[dt].map(d=>`<button data-od="${d}" class="${DN.has(d)?"done":dt<x?"late":dt===x?"now":""}">${d}</button>`).join("")}</div>`).join("")}</div>
    <p class="sub" style="margin-top:8px">Green done · red overdue · amber today · grey later. A day is done when all its cards are green (every card question answered right). Tap a day to open its notes.</p></div>
  <div class="panel"><h3>All plan days</h3>${dates.map(dt=>`<h4 class="tg-h">${tgDt(dt)}${dt===x?" · today":""}</h4>${t.plan[dt].map(d=>tgRow(d,DN,dt,x)).join("")}`).join("")}</div>
  ${early.length||extra.length?`<div class="panel"><h3>Outside the plan</h3><p class="sub">${extra.length?"New days added after the plan was made. ":""}They count as done when all their cards are green.</p>${early.concat(extra).map(d=>tgRow(d,DN,"",x)).join("")}</div>`:""}
  ${hasA?`<div class="panel"><h3>Reminders</h3>
    ${st==="off"?`<p class="sub tg-warn">Android is blocking notifications from CA Inter Daily.</p><button class="tg-k" id="tgAsk">Allow notifications</button>`:`<p class="sub">${t.rem.on?`Reminders today at ${tgSlots().map(tgHm).join(", ")}. A day with nothing pending sends none.`:"Reminders are off."}</p>`}
    <div class="row"><button class="tog ${t.rem.on?"on":""}" id="tgOn">${t.rem.on?"Reminders on":"Reminders off"}</button><button id="tgTest">Send a test reminder</button></div>
    <div class="tg-f"><label>Every<select id="tgEv">${opt([120,150,180],t.rem.ev,m=>m===150?"2½ hours":m/60+" hours")}</select></label>
    <label>First<select id="tgA">${opt([420,450,480,510,540,570,600],t.rem.a,tgHm)}</select></label>
    <label>Last by<select id="tgB">${opt([1140,1200,1260,1290,1320,1380],t.rem.b,tgHm)}</select></label></div>
    ${(m=>m?`<div class="tg-pv"><b>${m.t}</b><span>${m.b.replace(/\n/g,"<br>")}</span></div>`:"")(tgMsg(x,DN))}</div>`:""}
  ${tgPlanForm(s)}`;
  tgBind(v)}
function tgPlanForm(s){const t=tg(),x=today(),last=s.L.length?Math.max(...s.L.map(o=>o.d)):+KEYS[KEYS.length-1];
  return `<details class="panel tg-cp"><summary><b>Change the plan</b></summary><p class="sub">Completed days keep their dates. Pending days up to the last day are spread from today to the finish date, the extra days first.</p>
  <div class="tg-f"><label>Up to Day<select id="tgTo">${KEYS.map(k=>`<option value="${k}" ${+k===last?"selected":""}>${k}</option>`).join("")}</select></label>
  <label>Finish by<input type="date" id="tgEnd" value="${s.end&&s.end>=x?s.end:addDays(x,6)}" min="${x}" max="${EXAM}"></label></div>
  <button class="tg-k" id="tgRe">Re-plan from today</button><p class="sub" id="tgReM"></p></details>`}
function tgBind(v){const t=tg();
  v.querySelectorAll("[data-od]").forEach(b=>b.onclick=()=>tgOpen(b.dataset.od));
  const on=v.querySelector("#tgOn");if(on)on.onclick=()=>{t.rem.on=!t.rem.on;save();tgPush();if(t.rem.on&&window.Android&&Android.notifyState&&Android.notifyState()==="off")Android.askNotify();targetView()};
  const ask=v.querySelector("#tgAsk");if(ask)ask.onclick=()=>{try{Android.askNotify()}catch(e){}};
  const ts=v.querySelector("#tgTest");if(ts)ts.onclick=()=>{try{if(Android.notifyState()==="off"){Android.askNotify();return}Android.testNotify();ts.textContent="Sent ✓"}catch(e){}};
  [["#tgEv","ev"],["#tgA","a"],["#tgB","b"]].forEach(([id,k])=>{const e=v.querySelector(id);if(e)e.onchange=()=>{t.rem[k]=+e.value;save();tgPush();targetView()}});
  const re=v.querySelector("#tgRe");if(re)re.onclick=()=>{const m=v.querySelector("#tgReM");if(Date.now()-tgArm>4000){tgArm=Date.now();re.textContent="Tap again to re-plan";return}tgArm=0;
    const err=tgReplan(+v.querySelector("#tgTo").value,v.querySelector("#tgEnd").value||addDays(today(),6));if(err){m.textContent=err;return}targetView();scrollTo(0,0)}}
/* Today tab line and the Notes tab "Mark Day N as completed" button */
function tgTodayPanel(){try{const x=today(),s=tgStat(x);if(!s.L.length||(x>s.end&&!s.pend.length))return "";
  return `<button class="panel tg-tp ${s.carry.length?"bad":""}" data-go onclick="location.hash='target'"><b>Target · ${s.todays.length?tgList(s.todays):"catch-up"}</b><span>${s.pend.length?`Pending now: ${tgList(s.pend)}`:"Today's target is done"}${s.carry.length?` · ${s.carry.length} behind the plan`:""} · ${s.done.length}/${s.L.length} done ›</span></button>`}catch(e){return ""}}
function tgNoteBtn(day){const c=tgCg(day);return `<p class="tg-nl ${c.n&&c.g===c.n?"yes":""}">${c.n&&c.g===c.n?`✓ All ${c.n} cards green · Day ${day} completed for Target`:`Target: <b>${c.g}/${c.n}</b> cards green · Day ${day} counts as done at ${c.n}/${c.n}`}</p>`}
setTimeout(()=>{tg();tgPush();try{const t=tg();if(t.rem.on&&!t.asked&&window.Android&&Android.notifyState&&Android.notifyState()==="off"){t.asked=1;save();Android.askNotify()}}catch(e){}},1200);
