let rv=null;
/* REVIEW NAV RULE (1.21.11, Anand 22-11-2026): in a review session, "‹ Previous" opens the cards already marked, read only
   (answer shown, the mark and next date shown, nothing can be changed); "Skip ›" sets the current card aside without marking it.
   "Skipped n ›" (red dashed chip) brings the skipped cards back next; when the queue ends with cards skipped, the session
   offers them before closing. Skipped cards that are never marked stay due. */
function startReview(keys,name){rv={name,keys:keys.slice(),i:0,shown:false,picked:null,done:0,hist:[],skip:[],back:null,after:null}}
/* REVISE LINK RULE (1.24.4, Anand 25-11-2026): once a flashcard's answer is revealed, a link to the notes section it comes from
   ("Revise this section · Day N · Sec. x · title ›", a link only, never the section text) sits just below the answer, so he can
   revise BEFORE marking. Marking (Forgot / Unsure / Knew it) moves straight to the next card: no mark strip, no waiting card. */
const reviseLink=(day,id)=>{const n=sec(day,id);return n?`<button class="lnk rvrev" data-go="${day}|${id}"><small>Revise this section</small>Day ${day} · ${n.badge?n.badge+" · ":""}${n.name} ›</button>`:""};
const curMarked=()=>!!(rv&&rv.picked!==null);
const RVLAB={f:["Forgot","comes back again this session"],u:["Unsure","comes back tomorrow"],k:["Knew it",""]};
function revQHtml(it,p,head){const q=it.q,opt=q.m?q.m.c.map(c=>`A-${c[0]}, B-${c[1]}, C-${c[2]}, D-${c[3]}`):q.o;
  return `<div class="q"><div class="qh">${head}</div><p class="qt">${q.q}</p>${q.t?tbl(q.t):""}${q.st?`<ol class="st">${q.st.map(s=>`<li>${s}</li>`).join("")}</ol>`:""}${q.si?q.si.map((x,k)=>`<p class="qt"><b>Statement ${k?"II":"I"}:</b> ${x}</p>`).join(""):""}
    ${q.m?`<div class="lists"><div><h5>${q.m.h1}</h5><ol class="al">${mStrip(q.m.l1,0).map(x=>`<li>${x}</li>`).join("")}</ol></div><div><h5>${q.m.h2}</h5><ol>${mStrip(q.m.l2,1).map(x=>`<li>${x}</li>`).join("")}</ol></div></div>`:""}${q.q2?`<p class="qt">${q.q2}</p>`:""}
    <div class="opts">${opt.map((o,j)=>`<button class="opt ${p===null?"":j===q.a?"ok":j===p?"no":""}" data-o="${j}" ${p===null?"":"disabled"}><b>${"ABCD"[j]}</b><span>${o}</span></button>`).join("")}</div>
    ${p!==null?`<div class="ex"><b>Answer ${"ABCD"[q.a]}</b>${xr(q.x)}<div class="rd">Read: ${link(it.day,q.r)}</div></div>`:""}</div>`}
function revSkipChip(){return rv.skip.length?`<button class="rvskc" id="rvskc">Skipped ${rv.skip.length} ›</button>`:""}
function reviewView(){
  const v=document.getElementById("v-review");
  if(rv&&rv.back===null&&rv.i>=rv.keys.length&&rv.skip.length){
    v.innerHTML=`<div class="panel"><h3>${rv.done} reviewed · ${rv.skip.length} skipped</h3><p class="sub">The skipped cards are not marked yet and stay due until you mark them.</p>
    <div class="row"><button class="pri" id="rvgo">Go to the ${rv.skip.length} skipped</button><button id="rvend">Finish for now</button>${rv.hist.length?`<button id="rvprev">‹ Previous</button>`:""}</div></div>`;
    v.querySelector("#rvgo").onclick=()=>{rv.keys.push(...rv.skip);rv.skip=[];reviewView()};
    v.querySelector("#rvend").onclick=()=>{rv.left=rv.skip.length;rv.skip=[];reviewView()};
    v.querySelector("#rvprev")?.addEventListener("click",()=>{rv.back=rv.hist.length-1;reviewView()});
    return;
  }
  if(!rv||(rv.back===null&&rv.i>=rv.keys.length)){if(rv&&rv.done){plMark("rv")}
    const due=dueToday().length;
    v.innerHTML=`${rv?`<div class="panel"><h3>Session done · ${rv.done} reviewed</h3><p class="sub">Cards you knew come back later; cards you missed come back sooner.${rv.left?` ${rv.left} skipped card${rv.left>1?"s are":" is"} still due.`:""}</p></div>`:""}
    <div class="panel"><h3>Spaced review</h3><p class="sub">Each card has its own pace: when you know it, its gap grows (1, 3, then about 2–3 times longer each time); when you forget it, it comes back sooner. No gap is longer than a quarter of the days left before ${dmy(EXAM)}. Every card comes once more in the final sweep, ${dmy(addDays(EXAM,-3))} to ${dmy(addDays(EXAM,-1))}. At most ${S.cfg.cap} reviews a day (Settings), weakest first.</p>
    <div class="row"><button class="pri" id="rDue" ${due?"":"disabled"}>${due?`Review ${due} due`:"Nothing due"}</button>${KEYS.map(k=>`<button data-learn="${k}" ${newCount(k)?"":"disabled"}>Day ${k} · ${newCount(k)} new</button>`).join("")}</div></div>
    <div class="panel"><h3>Browse Day ${S.day} flashcards</h3><p class="sub">Flip through all ${D().flash.length} without changing the schedule.</p><button id="browse">Browse</button></div>`;
    v.querySelector("#rDue")?.addEventListener("click",()=>{startReview(dueToday(),"Due review");reviewView()});
    v.querySelectorAll("[data-learn]").forEach(b=>b.onclick=()=>{const k=b.dataset.learn;startReview(DAYS[k].flash.map((f,i)=>`f|${k}|${i}`).filter(x=>!S.srs[x]).slice(0,S.cfg.newCap),`Day ${k} · new flashcards`);reviewView()});
    v.querySelector("#browse").onclick=()=>{fi=0;shown=false;browse()};
    return;
  }
  /* read-only look at an earlier card of this session */
  if(rv.back!==null){
    const h=rv.hist[rv.back],it=itemOf(h.key),last=rv.back>=rv.hist.length-1-(curMarked()?1:0),atEnd=rv.i>=rv.keys.length;
    const top=`<div class="rvro"><b>Earlier card ${rv.back+1} of ${rv.hist.length-(curMarked()?1:0)}</b> · view only, the mark cannot be changed</div>`;
    const nav=`<div class="rvnav"><button id="rvp" ${rv.back?"":"disabled"}>‹ Previous</button><button class="pri" id="rvn">${last?(atEnd?"Back to the session":"Current card ›"):"Next ›"}</button></div>`;
    let body="";
    if(it&&it.type==="f"){const c=it.f,L=RVLAB[h.r]||["",""];
      body=`<div class="flash ro" style="${cv(colorOf(it.day,c.r))}"><div class="q">${c.q}</div><div class="a">${c.a}</div>${reviseLink(it.day,c.r)}</div>
      <div class="rvmark m-${h.r}">Your mark: <b>${L[0]}</b> · ${h.r==="k"&&h.due?backOn(h.due):L[1]}</div>`}
    else if(it){body=revQHtml(it,h.picked,`Day ${it.day} · ${it.q.s||""} · a question you missed`)+`<div class="rvmark m-${h.ok?"k":"f"}">You answered <b>${h.ok?"right":"wrong"}</b> · ${h.ok&&h.due?backOn(h.due):"comes back again this session"}</div>`}
    v.innerHTML=top+body+nav;
    v.querySelector("#rvp").onclick=()=>{if(rv.back>0){rv.back--;reviewView()}};
    v.querySelector("#rvn").onclick=()=>{rv.back=last?null:rv.back+1;reviewView()};
    scrollTo(0,0);return;
  }
  const key=rv.keys[rv.i],it=itemOf(key);if(!it){rv.keys.splice(rv.i,1);return reviewView()}
  const all=rv.keys.length+rv.skip.length;
  const prog=`<div class="rvtop"><p class="sub">${rv.name} · ${rv.i+1} of ${all}</p>${revSkipChip()}</div><div class="meter"><i style="width:${rv.i/all*100}%"></i></div>`;
  const canSkip=it.type==="f"||rv.picked===null;
  const answered=it.type==="q"&&rv.picked!==null;const prevN=rv.hist.length-(answered?1:0);
  const nav=`<div class="rvnav"><button id="rvp" ${prevN?"":"disabled"}>‹ Previous</button>${answered?`<button class="pri" id="nx">Next ›</button>`:canSkip?`<button id="rvs">Skip ›</button>`:""}</div>`;
  const rec=extra=>{rv.hist.push({key,...extra,due:S.srs[key]?.due})};
  if(it.type==="f"){
    const c=it.f;
    v.innerHTML=prog+`<div class="flash" id="fc" style="${cv(colorOf(it.day,c.r))}"><div class="q">${c.q}</div>${rv.shown?`<div class="a">${c.a}</div>${reviseLink(it.day,c.r)}`:`<div class="hint">Answer in your head, then tap to check</div>`}</div>
    ${rv.shown?`<div class="rate"><button class="f" data-r="f">Forgot<small>again today</small></button><button class="u" data-r="u">Unsure<small>tomorrow</small></button><button class="k" data-r="k">Knew it<small>${(()=>{const d=nextDue(key);if(d>=EXAM)return "done till exam";const n=dGap(today(),d);return "in "+n+" day"+(n>1?"s":"")})()}</small></button></div>`:""}`+nav;
    v.querySelector("#fc").onclick=e=>{if(e.target.closest("[data-go]")||rv.shown)return;rv.shown=true;reviewView()};
    v.querySelectorAll("[data-r]").forEach(b=>b.onclick=()=>{const r=b.dataset.r;schedule(key,r);mark(it.day,c.r,r==="k");logAttempt({id:c.id,_k:"flash"},r==="k"?1:r==="u"?.5:0,false,"f");rec({r});if(r==="f")rv.keys.push(key);rv.i++;rv.done++;rv.shown=false;touch();save();pill();reviewView();scrollTo(0,0)});
  }else{
    const q=it.q,p=rv.picked;
    v.innerHTML=prog+revQHtml(it,p,`Day ${it.day} · ${q.s||""} · a question you missed`)+nav;
    v.querySelectorAll("[data-o]").forEach(b=>b.onclick=()=>{rv.picked=+b.dataset.o;const ok=rv.picked===q.a;schedule(key,ok?"k":"f");mark(it.day,q.r,ok);logAttempt(q,ok,false,"r");{const kk=key.split("|");if(kk[0]==="q")qmark(kk[1],kk[2],+kk[3],ok)}if(!ok)S.map.push({d:dmy(today()),day:it.day,t:"Review",s:q.s||"",q:strip(q.q).slice(0,90),r:q.r});rec({picked:rv.picked,ok});touch();save();pill();reviewView();revShowAns()});
    v.querySelector("#nx")?.addEventListener("click",()=>{if(rv.picked!==q.a)rv.keys.push(key);rv.picked=null;rv.i++;rv.done++;reviewView();scrollTo(0,0)});
  }
  v.querySelector("#rvp").onclick=()=>{if(prevN){rv.back=prevN-1;reviewView()}};
  v.querySelector("#rvs")?.addEventListener("click",()=>{rv.skip.push(rv.keys.splice(rv.i,1)[0]);rv.shown=false;rv.picked=null;reviewView();scrollTo(0,0)});
  v.querySelector("#rvskc")?.addEventListener("click",()=>{if(answered){rv.keys.splice(rv.i+1,0,...rv.skip);rv.skip=[];return reviewView()}rv.keys.splice(rv.i,0,...rv.skip);rv.skip=[];rv.shown=false;reviewView()});
}
/* NO CLUE FLASHCARD RULE (1.29.2): the question side of a flashcard shows no day, subject, para, section or card title; the source shows only after the answer is revealed (Revise link in Review, source line in browse) */
/* REVIEW SCROLL RULE (1.26.1): after an answer in Review, bring the answer box and Next into view, clear of the star button; Next opens the next question at the top */
function revShowAns(){const go=()=>{const v=document.getElementById("v-review"),ex=v&&v.querySelector(".ex"),nv=v&&v.querySelector(".rvnav");if(!ex||!nv)return;const d=Math.min(nv.getBoundingClientRect().bottom-(innerHeight-96),ex.getBoundingClientRect().top-8);if(d>1)scrollBy({top:d,behavior:"smooth"})};requestAnimationFrame(()=>requestAnimationFrame(go))}
let fi=0,shown=false;
function browse(){
  const v=document.getElementById("v-review"),F=D().flash,c=F[fi];
  v.innerHTML=`<div class="row" style="justify-content:space-between"><p class="sub" style="margin:0">Day ${S.day} · browsing ${fi+1} of ${F.length}</p><button id="bk">Done</button></div>
  <div class="flash" id="fc" style="${cv(colorOf(S.day,c.r))}"><div class="q">${c.q}</div>${shown?`<div class="a">${c.a}</div><div class="code fcsrc">${fwhere(S.day,c.r)}</div>`:`<div class="hint">Tap to reveal</div>`}</div>
  <div class="row"><button id="fp">Previous</button><button class="pri" id="fn">Next</button></div>`;
  const go=d=>{fi=(fi+d+F.length)%F.length;shown=false;browse()};
  v.querySelector("#fc").onclick=()=>{shown=!shown;browse()};v.querySelector("#fp").onclick=()=>go(-1);v.querySelector("#fn").onclick=()=>go(1);v.querySelector("#bk").onclick=()=>{rv=null;reviewView()};
}

