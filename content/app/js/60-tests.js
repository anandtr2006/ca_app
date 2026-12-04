let cur=null;
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function testHome(){document.documentElement.classList.remove("paper-on");
  const v=document.getElementById("v-test"),T=D().sets,last=S.hist.slice(-4).reverse();
  v.innerHTML=`<p class="sub">Day ${S.day} · tap an option to see the answer and the reason at once. Wrong answers go to the revision map and come back in Review.</p>
  ${ctHtml()}
  ${paperPanel()}
  <h3 style="margin:18px 0 8px;font-size:1.05em">Day ${S.day} tests</h3>
  <div class="sets"><button class="set" data-s="ret" style="${cv("teal")}"><strong>Quick mixed test</strong><span>20 mixed questions from Day ${S.day}</span></button>
  ${KEYS.length>1?`<button class="set" data-s="all" style="${cv("pink")}"><strong>All-days quick test</strong><span>25 mixed questions from Days ${KEYS[0]}–${KEYS[KEYS.length-1]}</span></button>`:""}
  ${Object.entries(T).filter(([k])=>!HIDE(k)&&k!=="apply").map(([k,s])=>`<button class="set" data-s="${k}" style="${cv(SETC[k]||"teal")}"><strong>${s.name}</strong><span>${s.d} · ${s.q.length} Qs</span></button>`).join("")}
  ${T.apply?`<button class="set" id="goApply" style="${cv("green")}"><strong>${T.apply.name||"Exercises"}</strong><span>Numericals, journal entries, descriptive answers and recall · ${T.apply.q.length}</span></button>`:""}</div>
  ${last.length?`<h3 style="margin:20px 0 6px">Recent scores</h3>${tbl({h:["Date","Test","Score"],r:last.map(h=>[h.d,h.n,`${h.s} / ${h.t}`])})}`:""}`;
  v.querySelectorAll("[data-s]").forEach(b=>b.onclick=()=>start(b.dataset.s));
  v.querySelector("#goApply")?.addEventListener("click",()=>{location.hash="apply";applyStart(S.day)});
  paperWire(v);ctWire(v);
}
const pool=day=>["pyq","prac","hard"].flatMap(k=>(DAYS[day].sets[k]?.q||[]).map((q,i)=>({...q,day,_k:k,_i:i})));
/* Review rounds: options in a new random order each round (first attempt keeps the paper's order) */
const XOPT=/\b(all|none|both|neither|any)\s+(of\s+)?(the\s+)?(above|these|of these|of them)\b|\b(both|either|neither)\s+\(?[a-d]\)?\s+(and|or|nor)\s+\(?[a-d]\)?(?![\w])|(^|\s)\([a-d]\)(?=[\s,.;:]|$)|\boptions?\s+\(?[a-d]\)?(?![\w])|^\s*no (error|improvement|correction)( (is )?(needed|required))?\.?\s*$/i;
const optTxt=(q,j)=>q.m?`A-${q.m.c[j][0]}, B-${q.m.c[j][1]}, C-${q.m.c[j][2]}, D-${q.m.c[j][3]}`:q.o[j];
const LREF=/\b([Kk]ey|[Aa]nswer|[Oo]ptions?|[Cc]hoice|gives|prints|that time)((?:\s*\((?:official|coaching|no)[^)]*\))?\s*(?:is\s*)?:?\s*)(\([A-Da-d]\)|[A-D])(?![\w'’-])/g;
function reLetter(x,b){if(!x)return x;return String(x).replace(LREF,(m,w,sp,L)=>`${w}${/:/.test(sp)?sp:sp.replace(/\s+$/,"")+": "}“${optTxt(b,"abcd".indexOf(L.replace(/[()]/g,"").toLowerCase()))}”`)}
const isAR=q=>/Assertion/.test(q.q+" "+(q.q2||""));
const DPRE=/(Part|Schedule|List|Table|Form|Category|Group|Annexure|Appendix|Chapter|Class|Grade|Type|Item)\s$/;
function letterLeft(x,q){const t=strip(String(x||"")),re=new RegExp(`(^|[\\s(:;,/])\\(?${isAR(q)?"[BCD]":"[A-D]"}\\)?(?=[).,;:]|$|\\s+(and|or|nor|is|are|was|were|stays|gives|would|get|gets|also|state|states|each|alone|only)\\b|\\s*,\\s*\\(?[A-D]\\)?(?![\\w]))`,"g");let m;
  while((m=re.exec(t))){if(!DPRE.test(t.slice(Math.max(0,m.index-12),m.index+m[1].length)))return true}return false}
const noShuf=q=>!q||!Array.isArray(q.o)||q.o.length!==4||(!q.m&&q.o.some(o=>XOPT.test(strip(String(o)))))||letterLeft(reLetter(q.x,q),q);
function shufQ(q){
  const b=q._orig||q;if(noShuf(b))return {...q};
  const id=[0,1,2,3],prev=q._perm||id;let p;
  do{p=shuffle(id)}while(p.join()===prev.join()||p.indexOf(b.a)===prev.indexOf(b.a));
  return {...b,_orig:b,_perm:p,o:p.map(j=>b.o[j]),a:p.indexOf(b.a),m:b.m?{...b.m,c:p.map(j=>b.m.c[j])}:b.m,x:reLetter(b.x,b)};
}
function reviewRound(all){const w=all?cur.qs.slice():cur.qs.filter((q,i)=>cur.ans[i]!==q.a);if(!w.length)return;
  const nm=String(cur.name||"").replace(/^Retry: (all|wrong ones) · /,""),qs=w.map(shufQ);
  cur={name:(all?"Retry: all · ":"Retry: wrong ones · ")+nm,qs,p:cur.p,ans:qs.map(()=>null),done:false};renderTest();scrollTo(0,0)}
function start(k){
  let qs,name,p=null,nk=null;
  if(k==="ret"){qs=shuffle(pool(S.day)).slice(0,20);name=`Day ${S.day} quick mixed test`}
  else if(k==="all"){qs=shuffle(KEYS.flatMap(pool)).slice(0,25);name="All-days quick test"}
  else{const s=D().sets[k];qs=s.q.map((q,i)=>({...q,day:S.day,_k:k,_i:i}));name=`Day ${S.day} · ${s.name}`;p=s.p||null;nk=s.nokey||null}
  cur={name,qs,p,nokey:nk,ans:qs.map(()=>null),done:false};renderTest();scrollTo(0,0);
}
function qList(){
  if(!cur.done)return cur.paper?paperOne():cur.qs.map(qhtml).join("");
  const st=i=>cur.ans[i]===null?1:cur.ans[i]!==cur.qs[i].a?0:(cur.g&&cur.g[i])?2:3;
  const mode=cur.view||"wf";let idx=cur.qs.map((q,i)=>i);
  const nW=idx.filter(i=>st(i)===0).length,nB=idx.filter(i=>st(i)===1).length;
  if(mode==="wf")idx.sort((a,b)=>st(a)-st(b)||a-b);else if(mode==="wo")idx=idx.filter(i=>st(i)<2);
  const btn=(m,t)=>`<button class="qvb${mode===m?" sel":""}" data-qv="${m}">${t}</button>`;
  return `<div class="row qvbar" id="qvBar">${btn("wf","Wrong first")}${btn("wo",`Wrong${nB?" + blank":""} only · ${nW+nB}`)}${btn("all","All in order")}</div>
  <p class="sub" style="margin:6px 0 4px">${mode==="wf"?`Wrong answers first${nB?", then blank ones":""}${cur.g&&cur.g.some(Boolean)?", then lucky guesses":""}, then the rest. Numbers are the paper's own.`:mode==="wo"?"Only the questions you got wrong"+(nB?" or left blank":"")+".":"Every question, in the paper's order."}</p>`+
  (idx.length?idx.map(i=>qhtml(cur.qs[i],i)).join(""):`<p class="sub">Nothing wrong${nB?" or blank":""} — well done.</p>`)}
/* 1.15.23 ONE-QUESTION PAPER RULE (Anand, 16-11-2026): "I want to avoid scrolling so much. This is only for the retention tests."
   A running retention paper shows one question at a time. Tapping an option shows the result and reason right under it
   (in exam mode, only the choice) and brings the Previous / Next buttons into view; Next opens the next question at the top. */
function paperOne(){const N=cur.qs.length;if(cur.pi==null){const f=cur.ans.findIndex(a=>a===null);cur.pi=f<0?0:f}
  cur.pi=Math.max(0,Math.min(N-1,cur.pi));const i=cur.pi,q=cur.qs[i],nA=cur.ans.filter(a=>a!==null).length,ans=cur.ans[i]!==null;
  /* 1.17.5 SKIPPED LIST (Anand, 18-11-2026): "there is no way for me to check whether I have skipped any questions". The app remembers
     the furthest question reached (paper.pm); an unanswered question before it is "skipped", one after it "not reached yet". */
  const P0=cur.paper;if(P0.pm==null){let m=0;cur.ans.forEach((a,k)=>{if(a!==null)m=k});P0.pm=m}if(i>P0.pm)P0.pm=i;
  const skp=cur.ans.map((a,k)=>a===null&&k<P0.pm&&k!==i?k:-1).filter(k=>k>=0),nr=cur.ans.filter((a,k)=>a===null&&k>P0.pm).length;
  let pass="";
  const open=cur.ans.map((a,k)=>a===null?k:-1).filter(k=>k>=0&&k!==i);
  return `<p class="sub pn-top">Question <b>${i+1}</b> of ${N}</p>${pass}${qhtml(q,i)}${cur.paper.run?pNav():""}
  <div class="pskip">${skp.length?`<b>Skipped ${skp.length}:</b> ${skp.map(k=>`<button data-pj="${k}">Q${k+1}</button>`).join("")}`:`<span class="ok">No question skipped so far</span>`}${nr?`<span class="nr"> · ${nr} not reached yet</span>`:""}</div>
  <details class="pjump"><summary>Jump to a question</summary><p class="sub pjl"><i class="lg done"></i>answered <i class="lg skip"></i>skipped <i class="lg"></i>not reached</p><div class="pjg">${cur.qs.map((x,k)=>`<button data-pj="${k}" class="${k===i?"cur ":""}${cur.ans[k]!==null?"done":k<P0.pm?"skip":""}">${k+1}</button>`).join("")}</div></details><div class="pspace"></div>`}
/* 1.17.4 RESET BUTTON (Anand, 18-11-2026): "have the bottom two buttons to three buttons - previous, reset, next. The reset button would
   reset just the question on the screen for me to re attempt. This would not be there for Exam Mode." Reset clears only this question's
   answer; it is then marked as a guess (he can unmark it), so a re-attempt never counts as a clean first answer in the score and levels. */
function pNav(){const N=cur.qs.length,i=cur.pi||0,ans=cur.ans[i]!==null,ex=cur.paper&&cur.paper.exam;return `<div class="pnav" id="pnav"><button id="pprev"${i?"":" disabled"}>‹ Previous</button>${ex?"":`<button id="preset"${ans?"":" disabled"}>↺ Reset</button>`}${i<N-1?`<button class="${ans?"pri":""}" id="pnext">${ans?"Next ›":"Skip ›"}</button>`:`<button class="pri" id="pfin">Finish the paper</button>`}</div>`}
function pShow(i){const nv=document.getElementById("pnav");if(!nv)return;const d=nv.getBoundingClientRect().bottom-(innerHeight-14);if(d>0)scrollBy({top:d,behavior:"smooth"})}
const HEADSEL=".cp-h .sh,.nt>b,.tile b,.vd-v,.mn-w,.mn-l,.tl-d,.if-a,.tr-root,.eq-p>b,.divider,.g-title .sh,details.grp>summary .sh,details.sc>summary .sh,.on>b";
function fitHeads(root){try{(root||document).querySelectorAll(HEADSEL).forEach(el=>{if(!el.offsetParent&&el.offsetWidth===0)return;el.style.fontSize="";
  const box=el.closest("summary,.cp-h,.vd,.tile,.if-a,.mn-w,.divider")||el;let k=1;const over=()=>el.scrollWidth>el.clientWidth+1||box.scrollWidth>box.clientWidth+1;
  while(over()&&k>.62){k-=.06;el.style.fontSize=k+"em"}});eqHeads(root)}catch(e){}}
/* 1.15.27 (Anand, 16-11-2026): "I want the bottom lines of the box to be in the same level, so the heading boxes are in the same level.
   Adjust the font sizes accordingly." Side-by-side compare tiles: the taller heading's text shrinks (to 80% at most) toward the shorter
   one's height, then every heading in the row gets the same height, so their bottom edges line up. */
function eqHeads(root){(root||document).querySelectorAll(".g-cmp").forEach(g=>{const hs=[...g.querySelectorAll(":scope>.cp-t>.cp-h")].filter(h=>h.offsetWidth);
  hs.forEach(h=>h.style.minHeight="");const rows={};hs.forEach(h=>{const t=Math.round(h.closest(".cp-t").offsetTop);(rows[t]=rows[t]||[]).push(h)});
  Object.values(rows).forEach(r=>{if(r.length<2)return;for(let n=0;n<8;n++){const ht=r.map(h=>h.offsetHeight),mx=Math.max(...ht),mn=Math.min(...ht);if(mx-mn<3)break;
      const h=r[ht.indexOf(mx)],sh=h.querySelector(".sh")||h,k=parseFloat(sh.style.fontSize)||1;if(k<=.8)break;sh.style.fontSize=(k-.04).toFixed(2)+"em"}
    const sz=r.map(h=>parseFloat((h.querySelector(".sh")||h).style.fontSize)||1),km=Math.min(...sz);if(km<1)r.forEach(h=>{(h.querySelector(".sh")||h).style.fontSize=km+"em"});
    const mx=Math.max(...r.map(h=>h.offsetHeight));r.forEach(h=>{h.style.minHeight=mx+"px"})})})}
document.addEventListener("toggle",e=>{if(e.target&&e.target.open)fitHeads(e.target.closest("details.card")||e.target)},true);
window.addEventListener("resize",()=>fitHeads(document));
function pTop(){const go=()=>{const el=document.querySelector("#v-test .pbar");if(!el){scrollTo(0,0);return}scrollTo(0,Math.max(0,el.getBoundingClientRect().top+scrollY-6))};requestAnimationFrame(()=>{go();setTimeout(go,60)})}
function goFirstOpen(){if(!cur||cur.done)return;if(cur.paper){const f=cur.ans.findIndex(a=>a===null);if(f>=0&&f!==cur.pi){cur.pi=f;renderTest()}pTop();return}const i=cur.ans.findIndex(a=>a===null);if(i<0)return;let el=document.getElementById("tq"+i);if(!el)return;const p=el.previousElementSibling;if(p&&p.classList.contains("passage"))el=p;requestAnimationFrame(()=>{el.scrollIntoView({block:"start"});scrollBy(0,-10)})}
function qhtml(q,i){
  const opt=q.m?q.m.c.map(c=>`A-${c[0]}, B-${c[1]}, C-${c[2]}, D-${c[3]}`):q.o;const a=cur.ans[i];
  const P=cur.paper,exam=P&&P.exam&&!cur.done;
  return `${q._pass?`<div class="passage">${q._pass.map(x=>`<p>${x}</p>`).join("")}</div>`:""}<div class="q" id="tq${i}"><div class="qh">${i+1}. ${P?(cur.done||!P.exam?q._blk:""):(q.day!=S.day||cur.name.startsWith("All")?"Day "+q.day+" · ":"")+(q.s||"")}</div><p class="qt">${q.q}</p>
  ${q.t?tbl(q.t):""}${q.st?(q.bul?`<ul class="st">${q.st.map(s=>`<li>${s}</li>`).join("")}</ul>`:`<ol class="st">${q.st.map(s=>`<li>${s}</li>`).join("")}</ol>`):""}
  ${q.si?q.si.map((x,k)=>`<p class="qt"><b>Statement ${k?"II":"I"}:</b> ${x}</p>`).join(""):""}
  ${q.m?`<div class="lists"><div><h5>${q.m.h1}</h5><ol class="al">${mStrip(q.m.l1,0).map(x=>`<li>${x}</li>`).join("")}</ol></div><div><h5>${q.m.h2}</h5><ol>${mStrip(q.m.l2,1).map(x=>`<li>${x}</li>`).join("")}</ol></div></div>`:""}
  ${q.q2?`<p class="qt">${q.q2}</p>`:""}
  ${P?`<button class="gs ${cur.g[i]?"on":""}" data-g="${i}" ${cur.done?"disabled":""}>${cur.g[i]?"✓ Marked as a guess":"Not sure? Mark as a guess"}</button>`:""}
  <div class="opts">${opt.map((o,j)=>{let c="opt";const sh=!exam&&(cur.done||a!==null);if(sh){if(j===q.a)c+=" ok";else if(j===a)c+=" no"}else if(j===a)c+=" sel";return `<button class="${c}" data-q="${i}" data-o="${j}" ${sh?"disabled":""}><b>${"ABCD"[j]}</b><span>${o}</span></button>`}).join("")}</div>
  ${!exam&&(cur.done||a!==null)?`<div class="ex ${a===null?"":a===q.a?"good":"bad"}"><b>${a===null?"Not answered · answer "+"ABCD"[q.a]:a===q.a?"Correct · "+"ABCD"[q.a]:"Wrong · answer "+"ABCD"[q.a]+", you chose "+"ABCD"[a]}</b>${xr(q.x)}${q.r?`<div class="rd">Read: ${link(q.day,q.r)}</div>`:""}${a!==null&&a!==q.a?diagHtml(q):""}</div>`:""}</div>`;
}
/* 1.15.8 (Anand, 15-11-2026): after an answer the page re-renders; keep the tapped option at the same place on screen
   (checked again after the next frames, because the Android WebView can clamp the scroll while the page re-lays out). */
function keepAt(sel,top){const fix=()=>{const e=document.querySelector(sel);if(!e||!e.closest("section.view.on"))return;const d=e.getBoundingClientRect().top-top;if(Math.abs(d)>1)scrollBy(0,d)};fix();requestAnimationFrame(()=>{fix();requestAnimationFrame(fix)});setTimeout(fix,80);setTimeout(fix,250)}
function renderTest(){
  const v=document.getElementById("v-test"),n=cur.ans.filter(a=>a!==null).length,sc=cur.qs.filter((q,i)=>cur.ans[i]===q.a).length;
  const by={};if(cur.done)cur.qs.forEach((q,i)=>{const key=q.day+"|"+q.r;by[key]=by[key]||{t:0,ok:0,q};by[key].t++;if(cur.ans[i]===q.a)by[key].ok++});
  const pOn=!!(cur.paper&&!cur.done);document.documentElement.classList.toggle("paper-on",pOn);
  v.innerHTML=`<div class="row" style="justify-content:space-between"><h2 style="font-size:1.2em;margin:6px 0">${cur.name}</h2><button id="back">All tests</button></div>
  ${pOn?`<div class="pbar"><span>${n} of ${cur.qs.length} answered · <b id="tmr"></b></span><span class="pbb"><button id="pz">${cur.paper.run?"Pause":"Resume"}</button><button class="pri" id="fin">${cur.paper.ask?(cur.ans.some(a=>a===null)?`${cur.ans.filter(a=>a===null).length} blank · tap again`:"Tap again to finish"):"Finish"}</button></span></div>`:""}
  ${cur.done&&cur.paper?paperSummary():cur.done?`<div class="score">${sc} / ${cur.qs.length}</div><p class="sub">${cur.ans.filter((a,i)=>a!==null&&a!==cur.qs[i].a).length} wrong: added to the revision map and to tomorrow's review.${cur.ans.some(a=>a===null)?" "+cur.ans.filter(a=>a===null).length+" not answered.":""}</p>
  <h3 style="margin:12px 0 6px;font-size:1em">Topic-wise, weakest first</h3>${tbl({h:["Topic","Score"],r:Object.values(by).sort((x,y)=>x.ok/x.t-y.ok/y.t).map(o=>[link(o.q.day,o.q.r),`${o.ok} / ${o.t}`])})}
  <div class="row"><button class="pri" id="tomap">Open revision map</button><button id="retry">Retry wrong ones</button><button id="retryAll">Retry all</button><button id="copy">Copy results</button></div><p class="sub" style="margin:4px 0 0">Each retry puts the options in a new order, so you cannot answer by position.</p><p class="note" id="copied"></p>`:""}
  ${cur.p?`<div class="passage">${cur.p.map(x=>`<p>${x}</p>`).join("")}</div>`:""}
  ${cur.paper&&!cur.done&&!cur.paper.run?`<div class="panel" style="text-align:center;margin-top:16px"><h3>Paper paused</h3><p class="sub">The clock is stopped and the questions are hidden. Your answers so far are saved.</p><button class="pri" id="pz2">Resume the paper</button></div>`:qList()}
  ${cur.nokey&&cur.nokey.length?`<div class="nokey"><h3>Past questions with no usable key (for reading, not scored)</h3>${cur.nokey.map(q=>`<div class="q"><div class="qh">${q.s||""}</div><p class="qt">${q.q}</p>${q.st?`<ol class="st">${q.st.map(x=>`<li>${x}</li>`).join("")}</ol>`:""}${q.q2?`<p class="qt">${q.q2}</p>`:""}<div class="opts">${q.o.map((o,j)=>`<div class="opt"><b>${"ABCD"[j]||""}</b><span>${o}</span></div>`).join("")}</div><div class="ex">${xr(q.x).slice(2)}${q.r?`<div class="rd">Read: ${link(S.day,q.r)}</div>`:""}</div></div>`).join("")}</div>`:""}
  ${pOn?"":`<div class="bar row" style="justify-content:space-between">`}${cur.done?`<span><b>${cur.paper?cur.res.pct.toFixed(1)+"%":sc+" / "+cur.qs.length}</b> · ${cur.paper?"paper":"test"} finished</span><button class="pri" id="top">See summary</button>`:cur.paper?``:`<span>${n} of ${cur.qs.length} answered · <b>${sc} correct</b></span><button class="pri" id="sub">Finish</button>`}${pOn?"":"</div>"}`;
  v.querySelectorAll("#pz,#pz2").forEach(b=>b.onclick=()=>{if(cur.paper.run)pausePaper();else resumeTimer();renderTest();if(cur.paper.run)goFirstOpen();else scrollTo(0,0)});
  if(cur.paper&&!cur.done){tick();v.querySelector("#fin").onclick=()=>{if(cur.paper.ask){finishPaper();renderTest();scrollTo(0,0)}else{cur.paper.ask=true;renderTest()}}}
  v.querySelectorAll("[data-g]").forEach(b=>b.onclick=()=>{const i=+b.dataset.g;cur.g[i]=!cur.g[i];savePaper();const y=scrollY;renderTest();scrollTo(0,y)});
  v.querySelectorAll("[data-qv]").forEach(b=>b.onclick=()=>{cur.view=b.dataset.qv;renderTest();const el=document.getElementById("qvBar");if(el){el.scrollIntoView({block:"start"});scrollBy(0,-10)}});
  v.querySelector("#rmap")?.addEventListener("click",()=>{location.hash="map"});
  v.querySelector("#rcopy")?.addEventListener("click",()=>copyText(cur.res.text,document.getElementById("copied")));
  v.querySelector("#back").onclick=()=>{pausePaper();cur=null;testHome()};
  v.querySelectorAll("button.opt").forEach(b=>b.onclick=()=>{const i=+b.dataset.q,o=+b.dataset.o;if(cur.done)return;const top=b.getBoundingClientRect().top,sel=`#tq${i} button.opt[data-o="${o}"]`;try{b.blur()}catch(e){}
    if(cur.paper){if(cur.paper.exam)cur.ans[i]=cur.ans[i]===o?null:o;else{if(cur.ans[i]!==null)return;cur.ans[i]=o}cur.paper.ask=false;savePaper();renderTest();keepAt(sel,top);
      if(cur.ans[i]!==null)setTimeout(()=>pShow(i),320);return}
    if(cur.ans[i]!==null)return;cur.ans[i]=o;record(cur.qs[i],o);if(cur.ans.every(a=>a!==null))finish();renderTest();keepAt(sel,top)});
  v.querySelector("#top")?.addEventListener("click",()=>scrollTo(0,0));
  v.querySelector("#pprev")?.addEventListener("click",()=>{cur.pi--;renderTest();pTop()});
  v.querySelector("#pnext")?.addEventListener("click",()=>{cur.pi++;renderTest();pTop()});
  v.querySelector("#preset")?.addEventListener("click",()=>{const i=cur.pi||0;if(cur.done||cur.ans[i]===null)return;cur.ans[i]=null;cur.g[i]=true;(cur.rs=cur.rs||{})[i]=1;savePaper();renderTest();pTop()});
  v.querySelector("#pfin")?.addEventListener("click",()=>{const f=document.getElementById("fin");if(f){f.click();if(cur.paper&&cur.paper.ask)f.scrollIntoView({block:"center"})}});
  v.querySelector("#popen")?.addEventListener("click",e=>{e.preventDefault();cur.pi=cur.ans.findIndex(a=>a===null);renderTest();pTop()});
  v.querySelectorAll("[data-pj]").forEach(b=>b.onclick=()=>{cur.pi=+b.dataset.pj;renderTest();pTop()});
  v.querySelector("#sub")?.addEventListener("click",submit);
  v.querySelector("#tomap")?.addEventListener("click",()=>{location.hash="map"});
  v.querySelector("#retryAll")?.addEventListener("click",()=>reviewRound(true));
  v.querySelector("#retry")?.addEventListener("click",()=>reviewRound(false));
  v.querySelector("#copy")?.addEventListener("click",()=>{const w=cur.qs.map((q,i)=>cur.ans[i]===q.a?null:`${q.day!=S.day?"Day "+q.day+" ":""}${q.s} (marked ${cur.ans[i]===null?"—":"ABCD"[cur.ans[i]]}, key ${"ABCD"[q.a]})`).filter(Boolean);
    const txt=`${cur.name}: ${sc}/${cur.qs.length}. Wrong: ${w.join("; ")||"none"}`,msg=document.getElementById("copied");
    copyText(txt,msg)});
}

