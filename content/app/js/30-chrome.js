function pill(){const n=dueToday().length,el=document.getElementById("duePill");el.hidden=!n;el.textContent=n;const f=document.getElementById("fabPill");if(f){f.hidden=!n;f.textContent=n}}

const sel=document.getElementById("daySel");
sel.innerHTML=KEYS.map(k=>`<option value="${k}">Day ${k}</option>`).join("");
function head(){sel.value=S.day;document.getElementById("dayTitle").textContent=D().title;document.getElementById("dayMeta").textContent=D().meta}
sel.onchange=()=>{S.day=sel.value;save();cur=null;rv=null;fi=0;shown=false;head();notes();route()};
function updChaps(){document.querySelectorAll("#v-notes details.chap").forEach(c=>{const cs=[...c.querySelectorAll(":scope>.chb>details.card")];const g=cs.filter(d=>level(S.day,d.id)==="g").length;const all=cs.length&&g===cs.length;const dt=c.querySelector(":scope>summary .dot");if(dt){dt.className="dot"+(all?" g":"");dt.title=all?"all cards green":g+" of "+cs.length+" cards green"}const n=c.querySelector(":scope>summary .chn");if(n)n.textContent=cs.length+" card"+(cs.length===1?"":"s")+(g&&!all?" · "+g+" green":all?" · all green":"");c.classList.toggle("chg",!!all)})} function setFs(){document.documentElement.style.setProperty("--fs",S.fs+"px")}
/* 1.15.12 (Anand, 15-11-2026): night mode. The moon/sun button at the top right toggles S.night. Night uses the dark palette
   (data-theme=dark) on the Classic layout; the Paper skin is a light skin, so it is set aside at night and comes back by day. */
const MOON='<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M20.4 14.6A8.6 8.6 0 0 1 9.4 3.6a.6.6 0 0 0-.8-.7A9.6 9.6 0 1 0 21.1 15.4a.6.6 0 0 0-.7-.8z"/></svg>',
      SUN='<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="4.6" fill="currentColor"/><g stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 1.8v2.6M12 19.6v2.6M1.8 12h2.6M19.6 12h2.6M4.8 4.8l1.8 1.8M17.4 17.4l1.8 1.8M4.8 19.2l1.8-1.8M17.4 6.6l1.8-1.8"/></g></svg>';
function setThm(){const n=!!S.night,p=S.thm!=="classic"&&!n;const h=document.documentElement;h.dataset.theme=n?"dark":"light";h.classList.toggle("paper",p);h.classList.toggle("night",n);
  const b=document.getElementById("thm");if(b){b.textContent=S.thm!=="classic"?"Classic look":"Paper look";b.hidden=n}
  const nb=document.getElementById("nightB");if(nb){nb.innerHTML=(n?SUN:MOON)+"<span>"+(n?"Day mode":"Night mode")+"</span>";nb.setAttribute("aria-label",n?"Day mode":"Night mode");nb.title=n?"Day mode":"Night mode"}
  let m=document.querySelector('meta[name="theme-color"]');if(!m){m=document.createElement("meta");m.name="theme-color";document.head.appendChild(m)}m.content=n?"#000000":"#0b6f76"}
setThm();document.getElementById("thm").onclick=()=>{S.thm=S.thm==="classic"?"paper":"classic";setThm();save()};
document.getElementById("nightB").onclick=()=>{S.night=!S.night;setThm();save()};
/* 1.15.14 (Anand, 15-11-2026): UNIVERSAL SEARCH. Magnifier button beside the night toggle opens a search over every day's notes,
   every test question (with options and explanations), every flashcard and the Extras. All words must match (any order, any case).
   Tap a note to open its card with the first match marked; tap a question or flashcard to see its answer, with a link to its card. */
const LENS='<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M15.4 15.4l5.2 5.2" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';
let SRI=null;const srTA=document.createElement("textarea");
const srTxt=h=>{srTA.innerHTML=String(h||"").replace(/<\/?hn>/g,"").replace(/<br\s*\/?>|<\/(p|li|div|h\d|td|tr)>/gi," ").replace(/<[^>]+>/g," ");return srTA.value.replace(/\s+/g," ").trim()};
const srEsc=s=>s.replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function srIndex(){if(SRI)return SRI;SRI=[];
  KEYS.forEach(day=>{const d=DAYS[day];if(!d)return;
    (d.notes||[]).forEach(n=>{if(n.div||!n.id)return;const t=srTxt((n.badge||"")+" "+n.name+" "+(n.h||"")+" "+(n.html||""));SRI.push({k:"n",day,id:n.id,title:`Day ${day} · ${n.badge?n.badge+" · ":""}${srTxt(n.name)}`,t,l:t.toLowerCase()})});
    Object.entries(d.sets||{}).forEach(([sk,s])=>!HIDE(sk)&&(s.q||[]).forEach((q,i)=>{const parts=[q.q,(q.st||[]).join(" "),(q.si||[]).join(" "),q.m?[q.m.h1,q.m.l1.join(" "),q.m.h2,q.m.l2.join(" ")].join(" "):"",q.q2||"",(q.o||[]).join(" "),q.x||""];const t=srTxt(parts.join(" "));SRI.push({k:"q",day,sk,i,q,title:`Day ${day} · ${s.name}${q.s?" · "+q.s:""}`,t,l:t.toLowerCase()})}));
    (d.flash||[]).forEach((f,i)=>{const t=srTxt(f.q+" "+f.a);SRI.push({k:"f",day,i,f,title:`Day ${day} · Flashcard`,t,l:t.toLowerCase()})})});
  EXTRAS.forEach(x=>{(x.notes||[]).forEach(n=>{if(n.div||!n.id)return;const t=srTxt(n.name+" "+(n.h||"")+" "+(n.html||""));SRI.push({k:"x",xid:x.id,id:n.id,title:`${x.title} · ${srTxt(n.name)}`,t,l:t.toLowerCase()})});
    (x.flash||[]).forEach((f,i)=>{const t=srTxt(f.q+" "+f.a);SRI.push({k:"f",xid:x.id,i,f,title:`${x.title} · Flashcard`,t,l:t.toLowerCase()})})});
  return SRI}
function srSnip(t,words){const l=t.toLowerCase();let p=l.indexOf(words[0]);if(p<0)p=0;const s=Math.max(0,p-60),e=Math.min(t.length,p+140);
  let h=srEsc((s?"… ":"")+t.slice(s,e)+(e<t.length?" …":""));words.forEach(w=>{const re=new RegExp("("+w.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+")","gi");h=h.replace(re,"<mark>$1</mark>")});return h}
let srT=0,srLast=[];
function srRun(){const v=document.getElementById("srQ").value.trim().toLowerCase(),R=document.getElementById("srR"),N=document.getElementById("srN");
  if(v.length<2){R.innerHTML="";N.textContent="Type at least 2 letters. All the words you type must appear.";return}
  const words=v.split(/\s+/).filter(Boolean),only=document.getElementById("srDay").checked;
  const hits=srIndex().filter(e=>(!only||(e.day&&String(e.day)===String(S.day)))&&words.every(w=>e.l.includes(w)));srLast=hits;
  const g={n:[],q:[],f:[],x:[]};hits.forEach((e,j)=>g[e.k].push(j));
  N.textContent=hits.length?`${hits.length} match${hits.length>1?"es":""}`:"No matches. Try fewer or shorter words.";
  const grp=(k,lab)=>g[k].length?`<h4 class="sr-g">${lab} · ${g[k].length}</h4>`+g[k].slice(0,80).map(j=>{const e=hits[j];return `<button class="sr-r k${e.k}" data-j="${j}" type="button"><b>${srEsc(e.title)}</b><span>${srSnip(e.t,words)}</span></button><div class="sr-x" id="srx${j}" hidden></div>`}).join("")+(g[k].length>80?`<p class="sr-n">Showing the first 80. Add a word to narrow it down.</p>`:""):"";
  R.innerHTML=grp("n","Notes")+grp("q","Test questions")+grp("f","Flashcards")+grp("x","Extras");
  R.querySelectorAll(".sr-r").forEach(b=>b.onclick=()=>srOpen(+b.dataset.j,words))}
function srMark(root,words){if(!root)return;const w=words[0];const tw=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let nd;
  while((nd=tw.nextNode())){const i=nd.nodeValue.toLowerCase().indexOf(w);if(i<0)continue;let p=nd.parentElement;while(p&&p!==root){if(p.tagName==="DETAILS")p.open=true;p=p.parentElement}
    const r=document.createRange();r.setStart(nd,i);r.setEnd(nd,i+w.length);const m=document.createElement("mark");m.className="srhit";try{r.surroundContents(m)}catch(e){return}
    setTimeout(()=>{m.scrollIntoView({block:"center"})},60);setTimeout(()=>{const t=document.createTextNode(m.textContent);m.replaceWith(t)},9000);return}}
function srClose(){document.getElementById("srch").hidden=true;document.documentElement.classList.remove("sr-open")}
/* 1.21.3 SEARCH BACK RULE (Anand, 22-11-2026: "once i go to a search result and then go back by swiping, i cant again see the search results"):
   opening a result saves the search (words, "only this day", scroll of the list, the opened question box) on the back-stack
   entry of the screen under the search; back from the result restores that screen and reopens the search exactly as it was.
   A second back closes the search as before. */
function srState(j){return {q:document.getElementById("srQ").value,only:document.getElementById("srDay").checked,top:document.getElementById("srR").scrollTop,box:j==null?null:j}}
function srReopen(st){const o=document.getElementById("srch"),R=document.getElementById("srR");document.getElementById("srQ").value=st.q;document.getElementById("srDay").checked=!!st.only;
  o.hidden=false;document.documentElement.classList.add("sr-open");document.documentElement.classList.remove("nav-open");srRun();
  if(st.box!=null){const b=document.getElementById("srx"+st.box);if(b&&b.hidden){const words=st.q.trim().toLowerCase().split(/\s+/).filter(Boolean);srOpen(st.box,words)}}
  const put=()=>{R.scrollTop=st.top};put();requestAnimationFrame(()=>{put();setTimeout(put,120)})}
function srGo(e,words,j){if(typeof navPre!=="undefined"&&navPre&&!navPre.pushed&&Date.now()-navPre.t<1500){navPre.force=true;navPre.sr=srState(j)}srClose();if(e.k==="x"||(e.xid&&e.k!=="f")){location.hash="x-"+e.xid;setTimeout(()=>{xReveal(e.xid,e.id);const el=document.getElementById(e.id);if(el){el.open=true;srMark(el,words)}},200);return}
  openCard(e.day,e.id);setTimeout(()=>srMark(document.getElementById(e.id),words),260)}
function srOpen(j,words){const e=srLast[j];if(!e)return;if(e.k==="n"||e.k==="x"){srGo(e,words);return}
  const box=document.getElementById("srx"+j);if(!box)return;if(!box.hidden){box.hidden=true;return}
  let h="";if(e.k==="q"){const q=e.q,opt=q.m?q.m.c.map(c=>`A-${c[0]}, B-${c[1]}, C-${c[2]}, D-${c[3]}`):q.o||[];
    h=`<p class="qt">${q.q}</p>${q.st?`<ol class="st">${q.st.map(s=>`<li>${s}</li>`).join("")}</ol>`:""}${q.si?q.si.map((x,k)=>`<p class="qt"><b>Statement ${k?"II":"I"}:</b> ${x}</p>`).join(""):""}${q.m?`<div class="lists"><div><h5>${q.m.h1}</h5><ol class="al">${mStrip(q.m.l1,0).map(x=>`<li>${x}</li>`).join("")}</ol></div><div><h5>${q.m.h2}</h5><ol>${mStrip(q.m.l2,1).map(x=>`<li>${x}</li>`).join("")}</ol></div></div>`:""}${q.q2?`<p class="qt">${q.q2}</p>`:""}
      <ol class="sr-o2">${opt.map((o,k)=>`<li class="${k===q.a?"ok":""}"><b>${"ABCD"[k]}</b> ${o}</li>`).join("")}</ol><div class="ex good"><b>Answer ${"ABCD"[q.a]}</b>${xr(q.x)}</div>`}
  else h=`<p class="qt">${e.f.q}</p><div class="ex good">${e.f.a}</div>`;
  const rid=e.k==="q"?e.q.r:e.f.r;
  if(rid)h+=`<button class="sr-go" type="button">Open its card ›</button>`;
  box.innerHTML=h;box.hidden=false;setTimeout(()=>box.scrollIntoView({block:"nearest",behavior:"smooth"}),30);const b=box.querySelector(".sr-go");if(b)b.onclick=()=>srGo({k:e.xid?"x":"n",day:e.day,xid:e.xid,id:rid},words,j)}
document.getElementById("searchB").innerHTML=LENS;
document.getElementById("searchB").onclick=()=>{const o=document.getElementById("srch");o.hidden=false;document.documentElement.classList.add("sr-open");const i=document.getElementById("srQ");setTimeout(()=>{i.focus();i.select()},50);srRun()};
document.getElementById("srX").onclick=srClose;
document.getElementById("srQ").oninput=()=>{clearTimeout(srT);srT=setTimeout(srRun,220)};
document.getElementById("srQ").onkeydown=ev=>{if(ev.key==="Escape")srClose();if(ev.key==="Enter"){clearTimeout(srT);srRun();ev.target.blur()}};
document.getElementById("srDay").onchange=srRun;
window.addEventListener("hashchange",()=>{if(!document.getElementById("srch").hidden)srClose();if(location.hash!=="#test")document.documentElement.classList.remove("paper-on")});

document.getElementById("fsUp").onclick=()=>{S.fs=Math.min(24,S.fs+1);setFs();save();fitHeads(document)};
document.getElementById("fsDown").onclick=()=>{S.fs=Math.max(15,S.fs-1);setFs();save();fitHeads(document)};
const tbl=t=>`<div class="scroll"><table><thead><tr>${t.h.map(x=>`<th>${x}</th>`).join("")}</tr></thead><tbody>${t.r.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
function openCard(day,id){day=String(day);if(String(S.day)!==day){S.day=day;save();head();notes()}if(location.hash!=="#notes")skipJump=true;location.hash="notes";setTimeout(()=>{const el=document.getElementById(id);if(el){const ch=el.closest("details.chap");if(ch)ch.open=true;el.open=true;el.scrollIntoView()}},80)}

let skipJump=false;
function firstPending(){return [...document.querySelectorAll("#v-notes details.card")].find(d=>level(S.day,d.id)!=="g")||null}
function goPending(btn,from){const v=document.getElementById("v-notes"),t=(from&&[...v.querySelectorAll("details.card")].find(d=>(from.compareDocumentPosition(d)&Node.DOCUMENT_POSITION_FOLLOWING)&&level(S.day,d.id)!=="g"))||firstPending();
  v.querySelectorAll("details.card.nextp").forEach(d=>{if(d!==t)d.classList.remove("nextp")});
  v.querySelectorAll("details.chap").forEach(c=>{if(!c.open||(t&&c.contains(t)))return;if(t&&!(c.compareDocumentPosition(t)&Node.DOCUMENT_POSITION_FOLLOWING))return;const cs=[...c.querySelectorAll(":scope>.chb>details.card")];if(cs.length&&cs.every(d=>level(S.day,d.id)==="g"))c.open=false});
  const nb=document.getElementById("nxp");if(nb){nb.disabled=!t;nb.textContent=t?"Next pending":"All cards green"}
  if(!t){if(btn)scrollTo(0,0);return}
  const ch=t.closest("details.chap");if(ch&&!ch.open)ch.open=true;
  t.classList.remove("nextp","nxpulse");void t.offsetWidth;t.classList.add("nextp","nxpulse");setTimeout(()=>t.classList.remove("nxpulse"),3400);
  requestAnimationFrame(()=>requestAnimationFrame(()=>{t.scrollIntoView({block:"start"});scrollBy(0,-12)}))}
