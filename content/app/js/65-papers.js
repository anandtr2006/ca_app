/* ---------- Retention papers: built by the app, marked by the app ---------- */
/* 1.24.2 ONE PAPER PER DAY RULE (Anand, 25-11-2026): "Let there be only one retention paper … Remove all the paper matrices and replace it
   with the app based one. If I have not attempted it, show it as unattempted." The pen-and-paper scores of R01–R05 are gone; the Map tab
   lists one row per day's paper (R01 … last day), showing the latest app attempt of that paper, or "Not attempted". */
function latestPaper(n){let ix=-1;S.rp.papers.forEach((p,i)=>{if(+p.n===+n)ix=i});return ix}
const pad2=n=>String(n).padStart(2,"0");
const qkey=q=>`${q.day}|${q._k}|${q._i}`;
function copyText(t,msg){const ok=()=>{if(msg)msg.textContent="Copied."},no=()=>{if(msg)msg.textContent=t};
  try{if(window.Android&&Android.copy){Android.copy(t);ok();return}}catch(e){}
  try{navigator.clipboard.writeText(t).then(ok,no)}catch(e){no()}}
function pick(day,n,o={}){
  const D0=DAYS[day];if(!D0||n<=0)return[];
  const ks=o.ks||(D0.sets.ret?["ret"]:["prac","hard","pyq"]);
  let all=ks.flatMap(k=>(D0.sets[k]?.q||[]).map((q,i)=>({...q,day:String(day),_k:k,_i:i})));
  if(o.filter)all=all.filter(o.filter);if(o.taken)all=all.filter(q=>!o.taken.has(qkey(q)));
  all=shuffle(all).sort((a,b)=>(S.rp.seen[qkey(a)]||0)-(S.rp.seen[qkey(b)]||0));
  const out=[],used={};
  for(let pass=0;out.length<n&&pass<60;pass++)for(const q of all){if(out.length>=n)break;if(out.includes(q)||(used[q.r]||0)>pass)continue;used[q.r]=(used[q.r]||0)+1;out.push(q)}
  out.forEach(q=>o.taken&&o.taken.add(qkey(q)));return out;
}
function buildPaper(N){
  N=+N;const taken=new Set(),qs=[],add=(l,a)=>a.forEach(q=>{q._blk=l;qs.push(q)});
  /* RETENTION PAPER: every past question of Day N in its original wording, then NEW questions from the day's retention
     bank (never the card, practice or harder questions he has practised), then the days studied 1, 3, 7, 14 and 28 days
     earlier, his weak sub-topics, and the day's curveball questions (with one from each review day). */
  const pq=pick(N,999,{ks:["pyq"],taken});
  const rev=[[1,8],[3,6],[7,6],[14,6],[28,4]].filter(([g])=>DAYS[N-g]).map(([g,n])=>[N-g,pick(N-g,n,{taken})]);
  const weak=[];shuffle(Object.entries(S.rp.lv).filter(([k,l])=>l>=1&&l<=2&&+k.split("|")[0]<N).map(([k])=>k)).forEach(k=>{
    if(weak.length>=8)return;const[d,r]=k.split("|"),n0=sec(d,r);if(!n0||n0.tag==="RO")return;weak.push(...pick(d,1,{taken,filter:q=>q.r===r}))});
  const cbo=d=>DAYS[d].sets.ret?{filter:q=>(sec(d,q.r)||{}).tag==="CB"}:{ks:["curve"]};
  const all=(d,k)=>(DAYS[d].sets[k]?.q||[]).map((q,i)=>({...q,day:String(d),_k:k,_i:i})).filter(q=>!taken.has(qkey(q))).map(q=>(taken.add(qkey(q)),q));
  const cb=all(N,"curve");rev.forEach(([d])=>{if(cb.length<6)cb.push(...pick(d,1,{...cbo(d),taken}))});
  const fixed=pq.length+rev.reduce((a,x)=>a+x[1].length,0)+weak.length+cb.length;
  add(`Day ${N} · past questions`,pq);add(`Day ${N} · ${DAYS[N].sets.ret?"new questions":"first test"}`,pick(N,Math.max(10,60-fixed),{taken}));
  rev.forEach(([d,a])=>add(`Day ${d} · review`,a));add("Weak sub-topics",weak);add(`Day ${N} · curveball`,cb);
  return qs;
}
function nextPaperDay(){const k=KEYS.find(d=>latestPaper(d)<0);return k||KEYS[KEYS.length-1]}
function savedPaper(){try{return JSON.parse(localStorage.getItem("ca-paper"))}catch(e){return null}}
function savePaper(){if(!cur||!cur.paper||cur.done)return;try{localStorage.setItem("ca-paper",JSON.stringify({p:{n:cur.paper.n,exam:cur.paper.exam,mins:cur.paper.mins,used:cur.paper.used,run:cur.paper.run,pm:cur.paper.pm,custom:cur.paper.custom||null},name:cur.name,k:cur.qs.map(q=>[q.day,q.id,q._blk]),a:cur.ans,g:cur.g,t:Date.now()}))}catch(e){}}
const usedSec=P=>P.used+(P.run?(Date.now()-P.run)/1000:0);
function pausePaper(){const P=cur&&cur.paper;if(!P||cur.done||!P.run)return;P.used=usedSec(P);P.run=null;savePaper()}
function resumeTimer(){const P=cur&&cur.paper;if(!P||cur.done||P.run)return;P.run=Date.now();savePaper()}
document.addEventListener("visibilitychange",()=>{if(document.hidden&&cur&&cur.paper&&!cur.done&&cur.paper.run){pausePaper();if(location.hash==="#test")renderTest()}});
function startPaper(N,exam){const qs=buildPaper(N);cur={name:`Retention paper R${pad2(N)}`,qs,p:null,ans:qs.map(()=>null),g:qs.map(()=>false),done:false,paper:{n:+N,exam:!!exam,mins:Math.max(70,Math.round(qs.length*70/60)),used:0,run:Date.now()}};savePaper();renderTest();pTop()}
function resumePaper(){const sp=savedPaper();if(!sp)return;const qs=sp.k.map(([d,id,b])=>{const p=IDX.qi[id];if(!p)return null;const[dd,k,i]=p.split("|"),q=itemQ(p);return q?{...q,day:dd,_k:k,_i:+i,_blk:b}:null}).filter(Boolean);
  if(qs.length!==sp.k.length){localStorage.removeItem("ca-paper");testHome();return}
  const P={...sp.p};if(P.run){P.used+=Math.max(0,((sp.t||P.run)-P.run)/1000);P.run=null}
  cur={name:sp.name||`Retention paper R${pad2(sp.p.n)}`,qs,p:null,ans:sp.a,g:sp.g,done:false,paper:P};savePaper();renderTest();pTop()}
function paperPanel(){const sp=savedPaper(),nd=nextPaperDay(),last=S.rp.papers[S.rp.papers.length-1];
  return `<div class="panel rp"><h3>Retention paper</h3><p class="sub">The app builds the paper when you finish a day: every past ICAI question (PYQ, RTP, MTP) on that day's topics in its original wording, then new questions you have not practised (new wording, new figures, new options), then the days studied 1, 3, 7, 14 and 28 days earlier, your weak sub-topics and the day's curveball questions. About 60 questions, 70 seconds each, 1 mark each, ${negName().toLowerCase()} (Settings).</p>
  ${sp?`<div class="row"><button class="pri" id="rpRes">Resume R${pad2(sp.p.n)} · ${sp.a.filter(a=>a!==null).length} of ${sp.k.length} answered</button><button id="rpDis">Discard it</button></div>`:
  `<div class="row"><label class="lb">I have finished Day <select id="rpDay">${KEYS.map(k=>`<option ${k===nd?"selected":""}>${k}</option>`).join("")}</select></label></div>
  <label class="lb chk"><input type="checkbox" id="rpExam"> Exam mode: show answers only after I finish</label>
  <div class="row"><button class="pri" id="rpGo">Start the paper</button></div>`}
  ${last?`<p class="note">Last paper: R${pad2(last.n)} on ${last.d} · ${last.pct.toFixed(1)}%</p>`:`<p class="note">No paper attempted in the app yet; the first one is R01.</p>`}
  ${S.rp.papers.length?`<button class="pp-b" id="rpMap" style="width:100%;margin-top:10px"><b>Attempted papers</b><span>${new Set(S.rp.papers.map(p=>+p.n)).size} of ${KEYS.length} done · matrices in the Map tab</span><i>›</i></button>`:""}</div>`}
function paperWire(v){
  v.querySelector("#rpGo")?.addEventListener("click",()=>startPaper(v.querySelector("#rpDay").value,v.querySelector("#rpExam").checked));
  v.querySelector("#rpRes")?.addEventListener("click",resumePaper);
  v.querySelector("#rpDis")?.addEventListener("click",()=>{localStorage.removeItem("ca-paper");testHome()});
  v.querySelector("#rpMap")?.addEventListener("click",()=>{location.hash="map"});
}
/* 1.15.27 PAPER MATRIX (Anand, 16-11-2026): "I want the attempted retention tests once again … in a matrix form with the correct ones as
   green and the wrong ones as red, so that I can go and check which are the ones which I got wrong … at least these 2 days and for the
   future builds as well". Every finished paper is listed in the Tests tab; tapping it shows one square per question, block by block:
   green right, red wrong, grey blank, amber right-but-guessed. Tapping a square opens that question with your answer, the key, the reason
   and the card link. Papers finished from 1.15.27 store every question (k, a, g). Older papers (R06, R07) stored only the wrong, blank
   and guessed rows: their red, grey and amber squares are found again from the revision-map entries; their green squares cannot be opened. */
function ppCells(P){const N=P.N,cells=[];const bl=[];Object.entries(P.blocks||{}).forEach(([l,b])=>{for(let j=0;j<b[1];j++)bl.push(l)});
  const byI={};(P.rows||[]).forEach(r=>{byI[r.i]=r});
  for(let i=0;i<N;i++){let c={i,blk:bl[i]||""};
    if(P.k){const [d,k,ix,b]=P.k[i]||[];const q=DAYS[d]&&DAYS[d].sets[k]&&DAYS[d].sets[k].q[ix];c.blk=b||c.blk;const a=P.a[i],g=P.g&&P.g[i];
      c.q=q?{...q,day:String(d),_k:k,_i:ix,_blk:c.blk}:null;c.a=a;c.g=!!g;c.st=a===null||a===undefined?"bl":q&&a!==q.a?"wr":g?"gs":"ok"}
    else{const r=byI[i+1];if(!r){c.st="ok"}else{c.blk=r.blk||c.blk;c.st=r.st==="Blank"?"bl":r.st==="Guess, right"?"gs":"wr";c.g=/guess/i.test(r.st);c.a=r.a==="—"?null:"ABCD".indexOf(r.a);
      const m=(S.map||[]).find(e=>e.t===`Retention paper R${pad2(P.n)}`&&e.s==="Q"+(i+1)&&e.d===P.d);
      if(m){const D0=DAYS[m.day||r.day];if(D0)for(const [k,st] of Object.entries(D0.sets)){const ix=(st.q||[]).findIndex(q=>strip(q.q).slice(0,90)===m.q);if(ix>=0){c.q={...st.q[ix],day:String(m.day||r.day),_k:k,_i:ix,_blk:c.blk};break}}}}}
    cells.push(c)}return cells}
/* 1.15.29 (Anand, 16-11-2026): "Shouldn't the test metrics be part of the map section of the app?" The matrices live in the Map tab:
   its Retention papers table opens each paper's matrix in place; the Tests tab only points there. */
function pastView(ix,sel){const P=S.rp.papers[ix];let v=document.getElementById("ppMap");if(!v){map();v=document.getElementById("ppMap")}if(!P||!v)return;const C=ppCells(P);
  const n={ok:0,wr:0,bl:0,gs:0};C.forEach(c=>n[c.st]++);const groups=[];C.forEach(c=>{const g=groups[groups.length-1];if(g&&g.l===c.blk)g.c.push(c);else groups.push({l:c.blk,c:[c]})});
  const bad=C.filter(c=>c.st!=="ok").map(c=>c.i);let det="";
  if(sel!=null&&C[sel]){const c=C[sel];
    if(c.q){const saved=cur;cur={qs:[c.q],ans:[c.a===undefined?null:c.a],g:[!!c.g],done:true,paper:{exam:false},name:""};let h=qhtml(c.q,0);cur=saved;det=h.replace(/<div class="qh">1\./,`<div class="qh">${sel+1}.`)}
    else det=`<div class="q"><div class="qh">${sel+1}. ${c.blk}</div><p class="sub">${c.st==="ok"?"Correct. This paper was taken before the app saved whole papers (from v1.15.27), so a question you got right cannot be opened again.":"This question could not be found again (its revision-map entry is missing)."}</p></div>`;
    const bi=bad.indexOf(sel),pv=bad.filter(i=>i<sel).pop(),nx=bad.find(i=>i>sel);
    det=`<div id="ppDet">${det}<div class="pnav"><button data-pc="${pv??""}"${pv==null?" disabled":""}>‹ Previous wrong</button><button class="pri" data-pc="${nx??""}"${nx==null?" disabled":""}>Next wrong ›</button></div><p class="sub" style="text-align:center"><a href="#" id="ppUp">Back to the matrix</a></p></div>`}
  v.innerHTML=`<div class="row" style="justify-content:space-between"><h2 style="font-size:1.2em;margin:6px 0">R${pad2(P.n)} · matrix</h2><button id="ppBack">Close</button></div>
  <p class="sub" style="margin:2px 0 8px">${P.d}${P.exam?" · exam mode":""} · ${P.marks.toFixed(2)} / ${P.max} (${P.pct.toFixed(1)}%)</p>
  <div class="pp-leg"><span class="ok">${n.ok} right</span><span class="wr">${n.wr} wrong</span>${n.bl?`<span class="bl">${n.bl} blank</span>`:""}${n.gs?`<span class="gs">${n.gs} guessed right</span>`:""}</div>
  <p class="sub" style="margin:6px 0 10px">Tap a square to open its question.${P.k?"":" (Before v1.15.27 the app kept only the wrong, blank and guessed questions; green squares of this paper cannot be opened.)"}</p>
  <div id="ppM">${groups.map(g=>`<div class="pp-g"><div class="pp-gl">${g.l||"Questions"} · ${g.c.filter(c=>c.st==="ok").length}/${g.c.length}</div><div class="ppg">${g.c.map(c=>`<button class="pc ${c.st}${c.i===sel?" cur":""}" data-pc="${c.i}">${c.i+1}</button>`).join("")}</div></div>`).join("")}</div>${det}`;
  v.querySelector("#ppBack").onclick=()=>{v.innerHTML="";document.querySelectorAll("#v-map [data-pp]").forEach(x=>x.classList.remove("on"))};
  v.querySelectorAll("[data-pc]").forEach(b=>b.onclick=()=>{if(b.dataset.pc==="")return;pastView(ix,+b.dataset.pc);const d=document.getElementById("ppDet");if(d)requestAnimationFrame(()=>{d.scrollIntoView({block:"start"});scrollBy(0,-8)})});
  v.querySelector("#ppUp")?.addEventListener("click",e=>{e.preventDefault();document.getElementById("ppM").scrollIntoView({block:"start"});scrollBy(0,-60)})}
let tmrId=null;
function tick(){clearInterval(tmrId);const f=()=>{const el=document.getElementById("tmr");if(!cur||!cur.paper||cur.done||!el){clearInterval(tmrId);return}
    const left=Math.round(cur.paper.mins*60-usedSec(cur.paper));if(left<=0){clearInterval(tmrId);finishPaper();renderTest();scrollTo(0,0);return}
    el.textContent=`${Math.floor(left/60)}:${pad2(left%60)} left${cur.paper.run?"":" · paused"}`};f();tmrId=setInterval(f,1000)}
function finishPaper(){
  if(!cur||!cur.paper||cur.done)return;cur.done=true;clearInterval(tmrId);localStorage.removeItem("ca-paper");
  const ds=dmy(today()),N=cur.qs.length,rows=[],blocks={},grp={};let right=0,wrong=0,blank=0,guess=0;
  cur.qs.forEach((q,i)=>{const a=cur.ans[i],g=cur.g[i],ok=a===q.a;if(a===null)blank++;else if(ok)right++;else wrong++;if(g&&a!==null)guess++;
    const b=blocks[q._blk]=blocks[q._blk]||[0,0];b[1]++;if(ok)b[0]++;
    S.rp.seen[qkey(q)]=(S.rp.seen[qkey(q)]||0)+1;
    qmark(q.day,q._k,q._i,ok&&!g);if(a!==null)logAttempt(q,ok,g,"t");if(q.r){mark(q.day,q.r,ok&&!g);const k=q.day+"|"+q.r;(grp[k]=grp[k]||[]).push(ok&&!g)}
    if(!ok||g){rows.push({i:i+1,day:q.day,r:q.r,blk:q._blk,a:a===null?"—":"ABCD"[a],key:"ABCD"[q.a],st:a===null?"Blank":!ok?(g?"Wrong (guess)":"Wrong"):"Guess, right"});
      S.map.push({d:ds,day:q.day,t:cur.name,s:"Q"+(i+1),q:strip(q.q).slice(0,90),r:q.r});if(!ok)S.srs[`q|${q.day}|${q._k}|${q._i}`]={b:1,due:addDays(today(),1)}}});
  const slip=[],strong=[];Object.entries(grp).forEach(([k,v])=>{const prev=S.rp.lv[k]||0,all=v.every(Boolean),nw=all?(prev?Math.min(5,prev+1):2):1;
    if(prev>=2&&nw===1)slip.push(k);if(prev>=1&&nw>prev)strong.push(k);S.rp.lv[k]=nw});
  const marks=right-wrong*S.cfg.neg,max=N,pct=max?marks/max*100:0;
  const text=`R${pad2(cur.paper.n)} (${ds}, in the app): ${right}/${N} right, ${wrong} wrong, ${blank} blank, ${guess} guessed; ${marks.toFixed(2)}/${max}, ${negName().toLowerCase()} (${pct.toFixed(1)}%). By block: ${Object.entries(blocks).map(([l,b])=>`${l} ${b[0]}/${b[1]}`).join("; ")}. Wrong, blank or guessed: ${rows.map(r=>`Q${r.i} ${r.st} (Day ${r.day} · ${(sec(r.day,r.r)||{}).name||r.blk})`).join("; ")||"none"}.`;
  cur.res={right,wrong,blank,guess,marks,max,pct,blocks,rows,slip,strong,text};
  (cur.paper.custom?S.ct:S.rp.papers).push({name:cur.name,n:cur.paper.n,d:ds,N,right,wrong,blank,guess,marks,max,pct,blocks,rows,exam:cur.paper.exam,k:cur.qs.map(q=>[q.day,q._k,q._i,q._blk]),a:cur.ans.slice(),g:(cur.g||[]).slice()});
  S.hist.push({d:ds,n:cur.name,s:right,t:N});touch();save();pill();
}
const lvChip=k=>{const[d,r]=k.split("|"),n=sec(d,r);return n?`<button class="lnk" data-go="${d}|${r}">Day ${d} · ${n.badge?n.badge+" · ":""}${n.name} ›</button>`:""};
function mapRows(rows){return `<div class="scroll"><table class="stack"><thead><tr><th>Q</th><th>Status</th><th>You · key</th><th>Read</th></tr></thead><tbody>${rows.map(r=>`<tr><td data-l="Q">${r.i} · ${r.blk}</td><td data-l="Status">${r.st}</td><td data-l="You · key">${r.a} · ${r.key}</td><td data-l="Read">${r.r?link(r.day,r.r):"Day "+r.day+" · "+r.blk}</td></tr>`).join("")}</tbody></table></div>`}
function paperSummary(){const R=cur.res;
  return `<div class="score">${R.pct.toFixed(1)}%</div><p class="sub"><b>${R.marks.toFixed(2)} / ${R.max}</b> · ${negName().toLowerCase()} · ${R.right} right · ${R.wrong} wrong · ${R.blank} blank · ${R.guess} marked as guesses</p>
  ${tbl({h:["Block","Right"],r:Object.entries(R.blocks).map(([l,b])=>[l,`${b[0]} / ${b[1]}`])})}
  ${R.slip.length?`<h3 class="h3s">Slipping (back to level 1)</h3>${R.slip.map(lvChip).join("")}`:""}
  ${R.strong.length?`<h3 class="h3s">Getting stronger</h3>${R.strong.map(lvChip).join("")}`:""}
  <h3 class="h3s">Revision map: ${R.rows.length} to revise</h3>${R.rows.length?mapRows(R.rows):`<p class="sub">Nothing wrong, blank or guessed.</p>`}
  <div class="row"><button class="pri" id="rmap">Open retention map</button><button id="retry">Retry wrong ones</button><button id="retryAll">Retry all</button><button id="rcopy">Copy scorecard</button></div><p class="sub" style="margin:4px 0 0">Retry rounds practise only; they do not change the paper's score. Options come in a new order each round.</p><p class="note" id="copied"></p>
  <h3 class="h3s">All questions with answers</h3>`}

function record(q,a){
  const ok=a===q.a,ds=dmy(today());mark(q.day,q.r,ok);qmark(q.day,q._k,q._i,ok);logAttempt(q,ok,false,cur&&cur.timed?"t":"p");
  if(!ok){S.map.push({d:ds,day:q.day,t:cur.name,s:q.s||"",q:strip(q.q).slice(0,90),r:q.r});if(q._k!==undefined)S.srs[`q|${q.day}|${q._k}|${q._i}`]={b:1,due:addDays(today(),1)}}
  touch();save();pill();
}
function finish(){
  if(cur.done)return;cur.done=true;if(cur.plan)plMark(cur.plan);
  const sc=cur.qs.filter((q,i)=>cur.ans[i]===q.a).length;S.hist.push({d:dmy(today()),n:cur.name,s:sc,t:cur.qs.length});touch();save();pill();
}
function submit(){finish();renderTest();scrollTo(0,0)}

