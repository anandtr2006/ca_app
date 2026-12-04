/* ---------- Today's study plan (v3.0) ----------
   The app decides what to study next. Four steps, built fresh each day from the progress:
     1 Revise weak concepts      due review (capped, weakest first); if nothing is due, flashcards of weak concepts;
                                 if none, new flashcards of the plan day
     2 Learn today's concepts    the unread concept cards of the plan day (the Target plan's day for today, else the
                                 first day not yet read)
     3 Apply what you learned    up to 15 practice questions of the plan day not yet answered, then its exercises
     4 Daily retention check     10 mixed questions from earlier days (weak, wrong before or not yet seen)
   "Start recommended session" opens the first step not done. A step is done when its work is finished today
   (S.pl[date] marks the review, practice and check steps; reading is checked from the cards read). */
function plMark(k){const t=today();S.pl=S.pl||{};(S.pl[t]=S.pl[t]||{})[k]=1;Object.keys(S.pl).sort().slice(0,-14).forEach(d=>delete S.pl[d]);save()}
const plDone=k=>!!(S.pl&&S.pl[today()]&&S.pl[today()][k]);
const isConcept=n=>n&&!n.div&&n.id&&!META.test(n.name||"")&&!META.test(n.badge||"");
function planDay(){try{const s=tgStat(today());const o=s.todays.find(x=>!s.DN.has(x.d))||s.carry[0];if(o&&DAYS[o.d])return String(o.d)}catch(e){}
  const u=KEYS.find(k=>(DAYS[k].notes||[]).some(n=>isConcept(n)&&!S.read[k+"|"+n.id]));return u||KEYS[KEYS.length-1]}
function weakFlash(n){const o=[];concepts().forEach(c=>{const m=mastery(c.day,c.id).lv;if(m<1||m>2)return;(DAYS[c.day].flash||[]).forEach((f,i)=>{if(f.r===c.id)o.push(`f|${c.day}|${i}`)})});return shuffle(o).slice(0,n)}
function pracLeft(P){const s=DAYS[P].sets.prac;if(!s)return [];return s.q.map((q,i)=>({...q,day:P,_k:"prac",_i:i})).filter(q=>S.qr[qkey(q)]===undefined)}
function planSteps(){const P=planDay(),d=DAYS[P],t=today(),title=(d.title||"").replace(/^Day\s*\d+\s*·\s*/,"");
  const due=dueToday(),wf=due.length?[]:weakFlash(12),nf=due.length||wf.length?[]:d.flash.map((f,i)=>`f|${P}|${i}`).filter(x=>!S.srs[x]).slice(0,S.cfg.newCap);
  const rvKeys=due.length?due:wf.length?wf:nf;
  const unread=(d.notes||[]).filter(n=>isConcept(n)&&!S.read[P+"|"+n.id]);
  const pl=pracLeft(P).slice(0,15),apN=(d.sets.apply?.q||[]).filter(q=>!S.qa[q.id]).length;
  const steps=[
    {k:"rv",t:due.length?"Revise weak concepts":wf.length?"Revise weak concepts":"Learn new flashcards",
      s:rvKeys.length?`${rvKeys.length} ${due.length?"due cards, weakest first":"flashcards"} · ${Math.max(2,Math.ceil(rvKeys.length*.45))} min`:"Nothing due today",
      done:plDone("rv")||!rvKeys.length,go:()=>{startReview(rvKeys,due.length?"Today's review":wf.length?"Weak concepts":`Day ${P} · new flashcards`);location.hash="review"}},
    {k:"ln",t:"Learn today's concepts",s:unread.length?`Day ${P} · ${title} · ${unread.length} cards · ${Math.max(5,unread.length*2)} min`:`Day ${P} · all cards read`,
      done:!unread.length,go:()=>{S.day=P;save();head();notes();location.hash="notes"}},
    {k:"pr",t:"Apply what you learned",s:pl.length?`${pl.length} practice questions · ${Math.ceil(pl.length*1.3)} min`:apN?`${apN} exercises (numericals, entries, descriptive) · ${apN*3} min`:"All practice answered",
      done:plDone("pr")||(!pl.length&&!apN),go:()=>{if(pl.length){S.day=P;save();head();cur={name:`Day ${P} · practice`,qs:pl,p:null,ans:pl.map(()=>null),done:false,plan:"pr"};location.hash="test";renderTest();scrollTo(0,0)}else{location.hash="apply";applyStart(P,true)}}},
    {k:"rc",t:"Daily retention check",s:"10 mixed questions from earlier days · 10 min",done:plDone("rc"),
      go:()=>{const qs=buildCustom({src:"mixed",n:10,before:+P});cur={name:"Daily retention check",qs,p:null,ans:qs.map(()=>null),done:false,plan:"rc"};location.hash="test";renderTest();scrollTo(0,0)}}];
  return {P,steps}}
function planHtml(){const {P,steps}=planSteps(),nx=steps.findIndex(s=>!s.done);
  return `<div class="panel"><h3>Your study plan today</h3>${steps.map((s,i)=>`<div class="pl-s ${s.done?"dn":i===nx?"nx":""}"><div class="pl-n">${s.done?"✓":i+1}</div><div><b>${s.t}</b><span>${s.s}</span></div>${s.done?"":`<button class="pl-go" data-pl="${i}">Go</button>`}</div>`).join("")}
  ${nx<0?`<p class="sub" style="margin-top:8px">All four steps done today. Anything more is a bonus: try Tests > Build a test.</p>`:`<button class="pri cc-start" id="ccStart">${steps.some(s=>s.done)?"Continue":"Start"} recommended session · step ${nx+1}</button>`}</div>`}
function planWire(v){const {steps}=planSteps();v.querySelectorAll("[data-pl]").forEach(b=>b.onclick=()=>steps[+b.dataset.pl].go());
  const st=v.querySelector("#ccStart");if(st)st.onclick=()=>{const s=steps.find(x=>!x.done);if(s)s.go()}}
