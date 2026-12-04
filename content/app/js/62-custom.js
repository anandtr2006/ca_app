/* ---------- Custom test builder (v3.0) ----------
   Tests > Build a test: pick papers, which questions (weak concepts, wrong before, never attempted, past ICAI
   questions or mixed), how many (10, 25, 50, 100), difficulty, and timed or not. Untimed runs as practice (answer and
   reason at once); timed runs as an exam (answers after Finish, 72 seconds a question, marking as in Settings).
   Difficulty comes from the set: easy = card checks; medium = practice, past questions, retention bank;
   hard = harder and curveball. Results of timed tests are kept in S.ct (the Progress tab lists them). */
const DIFF={card:"easy",prac:"medium",pyq:"medium",ret:"medium",hard:"hard",curve:"hard"};
const ctSpec=()=>Object.assign({papers:grpPapers().slice(),src:"mixed",n:25,diff:"mixed",timed:false},S.ctLast||{});
function ctPool(spec){const o=[];KEYS.forEach(day=>{if(spec.before&&+day>=spec.before&&KEYS.length>1)return;if(spec.papers&&!spec.papers.includes(dayPaper(day)))return;
  Object.entries(DAYS[day].sets||{}).forEach(([k,s])=>{if(!DIFF[k])return;(s.q||[]).forEach((q,i)=>{if(q.a===undefined)return;o.push({...q,day,_k:k,_i:i})})})});
  if(spec.before&&!o.length)return ctPool({...spec,before:0});return o}
function buildCustom(spec){let all=ctPool(spec);
  if(spec.diff&&spec.diff!=="mixed")all=all.filter(q=>DIFF[q._k]===spec.diff);
  const seen=q=>S.qa[q.id]&&S.qa[q.id].length,qrv=q=>S.qr[qkey(q)];
  if(spec.src==="weak")all=all.filter(q=>{const m=mastery(q.day,q.r);return m.lv>=1&&m.lv<=2&&m.acc!==null});
  else if(spec.src==="wrong")all=all.filter(q=>qrv(q)===0||!!lastWrong(q.id));
  else if(spec.src==="new")all=all.filter(q=>!seen(q)&&qrv(q)===undefined);
  else if(spec.src==="pyq")all=all.filter(q=>q._k==="pyq");
  /* mixed: never-seen and weak first, then the rest, one question per concept before a second one */
  const pr=q=>(seen(q)?1:0)+(qrv(q)===0?-1:0)+Math.random()*.9;
  all=all.sort((a,b)=>pr(a)-pr(b));const out=[],used={};
  for(let pass=0;out.length<spec.n&&pass<20;pass++)for(const q of all){if(out.length>=spec.n)break;if(out.includes(q)||(used[q.day+q.r]||0)>pass)continue;used[q.day+q.r]=(used[q.day+q.r]||0)+1;out.push(q)}
  return shuffle(out).map(q=>({...q,_blk:`Day ${q.day} · ${(DIFF[q._k]||"").replace(/^./,c=>c.toUpperCase())}`}))}
function startCustom(spec){S.ctLast=spec;save();const qs=buildCustom(spec);if(!qs.length)return false;
  const nm=`Custom test · ${qs.length} questions`;
  if(spec.timed){cur={name:nm,qs,p:null,ans:qs.map(()=>null),g:qs.map(()=>false),done:false,timed:true,paper:{n:0,custom:spec,exam:true,mins:Math.max(5,Math.ceil(qs.length*1.2)),used:0,run:Date.now()}};savePaper()}
  else cur={name:nm,qs,p:null,ans:qs.map(()=>null),done:false};
  location.hash="test";renderTest();pTop();return true}
function ctHtml(){const s=ctSpec(),ch=(k,opts)=>`<div class="chips">${opts.map(([v,l])=>`<button type="button" data-ct="${k}" data-v="${v}" class="${(k==="papers"?s.papers.includes(v):String(s[k])===String(v))?"on":""}">${l}</button>`).join("")}</div>`;
  return `<div class="panel ctb"><h3>Build a test</h3><p class="sub">Your own test from every day studied, without changing the daily plan.</p>
  <label>Papers</label>${ch("papers",Object.entries(PAPERS).map(([k,v])=>[k,k+" "+v.split(" ")[0]]))}
  <label>Questions</label>${ch("src",[["weak","Weak concepts"],["wrong","Wrong before"],["new","Never attempted"],["pyq","Past ICAI questions"],["mixed","Mixed"]])}
  <label>How many</label>${ch("n",[[10,"10"],[25,"25"],[50,"50"],[100,"100"]])}
  <label>Difficulty</label>${ch("diff",[["easy","Easy"],["medium","Medium"],["hard","Hard"],["mixed","Mixed"]])}
  <label>Mode</label>${ch("timed",[[false,"Practice (answers at once)"],[true,"Timed exam"]])}
  <p class="sub" id="ctInfo" style="margin-top:10px"></p><div class="row"><button class="pri" id="ctGo">Start the test</button></div></div>`}
function ctWire(v){const s=ctSpec(),info=()=>{const n=buildCustom(s).length;const e=v.querySelector("#ctInfo");if(e)e.textContent=n?`${n} questions${s.timed?` · ${Math.max(5,Math.ceil(n*1.2))} minutes · ${negName().toLowerCase()}`:""}`:"No questions match: widen the choice."};
  v.querySelectorAll("[data-ct]").forEach(b=>b.onclick=()=>{const k=b.dataset.ct;let val=b.dataset.v;if(k==="n")val=+val;if(k==="timed")val=val==="true";
    if(k==="papers"){const i=s.papers.indexOf(val);if(i>=0)s.papers.splice(i,1);else s.papers.push(val);b.classList.toggle("on")}else{s[k]=val;v.querySelectorAll(`[data-ct="${k}"]`).forEach(x=>x.classList.toggle("on",x===b))}
    S.ctLast=s;info()});
  const go=v.querySelector("#ctGo");if(go)go.onclick=()=>{if(!startCustom(s))info()};info()}
