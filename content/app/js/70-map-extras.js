let clr=false;
function map(){
  const v=document.getElementById("v-map"),m=S.map.slice().reverse();
  const by={};m.forEach(x=>{const k=(x.day||12)+"|"+x.r;by[k]=(by[k]||0)+1});
  const top=Object.entries(by).sort((a,b)=>b[1]-a[1]).slice(0,6);
  const pp=S.rp.papers,lv=Object.entries(S.rp.lv).filter(([k])=>DAYS[k.split("|")[0]]&&sec(...k.split("|")));
  const byDay={};lv.forEach(([k,l])=>{const d=k.split("|")[0];(byDay[d]=byDay[d]||[]).push([k,l])});
  v.innerHTML=`<div class="panel"><h3>Retention papers</h3>
  ${tbl({h:["Paper","Date","Score"],r:KEYS.map(d=>{const i=latestPaper(d),p=pp[i];return i<0?[`R${pad2(d)} · <span class="na">not attempted</span>`,"—","—"]:[`<button class="lnk" data-pp="${i}">R${pad2(p.n)} · open its matrix ›</button>`,p.d,`${p.pct.toFixed(1)}% · ${p.marks.toFixed(1)}/${p.max}`]})})}
  ${pp.length?`<p class="sub" style="margin:6px 0 0">Tap a paper to see its matrix here: every question as a square, green right, red wrong, grey blank, amber guessed.</p>`:""}<div id="ppMap"></div></div>
  <div class="panel"><h3>Strength of each sub-topic</h3><p class="sub">Level 1 to 5. Right and not guessed in a retention paper: up one level. Wrong, blank or guessed: back to level 1. Levels 1 and 2 return in the weak slot of the next paper.</p>
  ${lv.length?Object.keys(byDay).sort((a,b)=>a-b).map(d=>`<details class="lvd"><summary>Day ${d} · ${byDay[d].length} tested · ${byDay[d].filter(x=>x[1]<=2).length} weak</summary>${byDay[d].sort((a,b)=>a[1]-b[1]).map(([k,l])=>{const n=sec(...k.split("|"));return `<button class="lv l${l}" data-go="${k}"><b>${l}</b><span>${n.badge?n.badge+" · ":""}${n.name}</span></button>`}).join("")}</details>`).join(""):`<p class="sub">No levels yet. They start with your first retention paper in the app.</p>`}</div>
  <h3 style="margin:18px 0 6px;font-size:1.05em">Every question missed</h3><p class="sub">Each question got wrong, and where to read for it. Most-missed first.</p>
  ${m.length?`<div class="tiles">${top.map(([k,n])=>{const[d,r]=k.split("|");const s=sec(d,r)||{};return `<button class="tile" data-day="${d}" data-id="${r}" style="${cv(s.c||"teal")}"><b>${s.badge||s.name||r}</b><span>Day ${d} · ${n} wrong${s.page?" · p. "+s.page:""}</span></button>`}).join("")}</div>
  <div class="scroll"><table class="stack"><thead><tr><th>Date</th><th>Question</th><th>Read</th></tr></thead><tbody>${m.map(x=>`<tr><td data-l="Date">${x.d}</td><td data-l="Question">${x.s?"<b>"+x.s+"</b> · ":""}${x.q}…</td><td data-l="Read">${link(x.day||12,x.r)}</td></tr>`).join("")}</tbody></table></div>
  <div class="row" style="margin-top:12px"><button id="clr">${clr?"Tap again to clear":"Clear map"}</button></div>`
  :`<p>No wrong answers yet. Take a test from the Tests tab; anything you miss lands here with its card and page.</p>`}
  <div class="panel" style="margin-top:18px"><h3>Backup</h3><p class="sub">Backup and restore are in Settings (menu > Settings).</p><a class="lnk" href="#settings">Open Settings ›</a></div>`;
  v.querySelectorAll("[data-pp]").forEach(b=>b.onclick=()=>{v.querySelectorAll("[data-pp]").forEach(x=>x.classList.toggle("on",x===b));pastView(+b.dataset.pp,null);const m=document.getElementById("ppMap");requestAnimationFrame(()=>{m.scrollIntoView({block:"start"});scrollBy(0,-10)})});
  v.querySelector("#clr")?.addEventListener("click",()=>{if(clr){S.map=[];save();clr=false}else clr=true;map()});
  v.querySelectorAll("[data-id]").forEach(a=>a.onclick=()=>openCard(a.dataset.day,a.dataset.id));
}

S.xr=S.xr&&typeof S.xr==="object"?S.xr:{};
const xDays=id=>Array.isArray(S.xr[id])?S.xr[id]:[];
const xStreak=id=>{const ds=xDays(id);let n=0;for(let d=today();ds.includes(d);d=addDays(d,-1))n++;if(!n&&ds.includes(addDays(today(),-1))){for(let d=addDays(today(),-1);ds.includes(d);d=addDays(d,-1))n++}return n};
function xStatus(id){const xx=EXTRAS.find(e=>e.id===id);if(xx&&xx.pick)return {done:false,st:0,txt:"Ready reckoner · choose a Code"};const done=xDays(id).includes(today()),st=xStreak(id);return {done,st,txt:done?`Done today ✓${st>1?` · ${st}-day streak`:""}`:`Not read today${st?` · streak ${st}`:""}`}}
function drawerList(){const L=document.getElementById("drwList");L.innerHTML=EXTRAS.map(x=>{const t=xStatus(x.id);return `<button class="tile xi ${t.done?"dn":""}" data-x="${x.id}" style="${cv(x.pick?"teal":"amber")}"><b>${x.title}</b><span>${t.txt}</span></button>`}).join("")||`<p class="sub">No extras yet.</p>`;L.querySelectorAll("[data-x]").forEach(b=>b.onclick=()=>{closeDrw();location.hash="x-"+b.dataset.x})}
function openDrw(){drawerList();const d=document.getElementById("drw");d.hidden=false;requestAnimationFrame(()=>d.classList.add("on"))}
function closeDrw(){const d=document.getElementById("drw");d.classList.remove("on");setTimeout(()=>d.hidden=true,180)}
/* 1.17.11 UPDATE BUTTON RULE: menu tile "Check for updates" -> Android.checkUpdate() (Updater.java). New content is
   downloaded and the page reloads in place (progress kept); an update that changes the app itself asks to install the APK. */
function updMsg(m){const e=document.getElementById("updS");if(e)e.textContent=m}
(function(){try{if(window.Android&&Android.checkUpdate){document.getElementById("updBox").hidden=false;
 document.getElementById("updT").onclick=()=>{updMsg("Checking for updates…");Android.checkUpdate()}}}catch(e){}})();
document.getElementById("menuB").onclick=openDrw;document.getElementById("drwX").onclick=closeDrw;document.getElementById("drwBg").onclick=closeDrw;
function xReveal(xid,cid){const x=EXTRAS.find(e=>e.id===xid);if(!x||!x.pick)return;let g=-1,f=-1;x.notes.forEach(n=>{if(n.div)g++;else if(n.id===cid)f=g});S.xg=S.xg||{};if(f>=0&&f!==(+S.xg[xid]||0)){S.xg[xid]=f;save();extraView(xid)}}
function extraView(id){
  const x=EXTRAS.find(e=>e.id===id),v=document.getElementById("v-extra");if(!x)return;
  const byCard={};(x.flash||[]).forEach(f=>{(byCard[f.r]=byCard[f.r]||[]).push(f)});
  const rk=c=>"x:"+id+"|"+c;
  /* 1.16.2 READY RECKONER (Anand, 17-11-2026): an extra marked "pick" in extras.tsv turns its {div=1} dividers into a drop-down
     (one option per Code); only the chosen group's cards show; the choice is kept in S.xg; no "Done for today" streak. */
  const groups=[];if(x.pick)x.notes.forEach(n=>{if(n.div)groups.push({name:n.name,cards:[]});else if(groups.length)groups[groups.length-1].cards.push(n)});
  S.xg=S.xg||{};const gi=x.pick?Math.max(0,Math.min(+S.xg[id]||0,groups.length-1)):0;
  const shown=x.pick?groups[gi].cards:x.notes;const cards=shown.filter(n=>!n.div);
  const card=n=>`<details class="card" id="${n.id}" style="${cv(n.c)}"><summary>${n.badge?`<span class="badge">${n.badge}</span>`:""}<span class="ttl"><strong>${n.name}${n.tag?`<span class="tag ${n.tag}">${TAGN[n.tag]}</span>`:""}</strong>${n.h?`<em>${n.h}</em>`:""}</span><span class="side"><span class="dot ${S.read[rk(n.id)]?"g":""}" title="opened"></span></span></summary><div class="body nb">${n.html}${byCard[n.id]?`<div class="rc"><h4>Recall check — answer, then tap</h4>${byCard[n.id].map(f=>`<div class="rcq"><div>${f.q}</div><div class="ra">${f.a}</div><div class="rh">tap to reveal</div></div>`).join("")}</div>`:""}</div></details>`;
  const t=xStatus(id),rd=cards.filter(n=>S.read[rk(n.id)]).length;
  v.innerHTML=`<div class="panel xhead"><p class="sub" style="margin:0 0 2px">${x.pick?"Extras · ready reckoner":"Extras · read daily"}</p><h2 style="margin:0 0 4px">${x.title}</h2><p class="sub">${x.meta}</p>${x.pick?`<label class="xpick"><span>Code</span><select id="xSel" aria-label="Choose the Code">${groups.map((g,i)=>`<option value="${i}" ${i===gi?"selected":""}>${g.name}</option>`).join("")}</select></label>`:""}<div class="meter"><i style="width:${rd/cards.length*100}%"></i></div><p class="sub" style="margin:6px 0 8px">${rd}/${cards.length} cards opened${x.pick?" in this Code":" · "+t.txt}</p><div class="row"><button id="xOpen">Open all</button><button id="xBack">Back to Today</button></div></div>`+shown.map(card).join("")+(x.pick?"":
  `<div class="panel"><h3>${t.done?"Done for today ✓":"Finished today's reading?"}</h3><p class="sub">${t.done?"Come back tomorrow; the streak grows each day you finish.":"Tap when you have read the tiles, the R200 run, the news card and the traps."}</p><button class="pri" id="xDone" ${t.done?"disabled":""}>${t.done?`Read on ${xDays(id).length} day${xDays(id).length>1?"s":""}`:"Done for today"}</button></div>`);
  if(x.pick){const sl=v.querySelector("#xSel");sl.onchange=()=>{S.xg[id]=+sl.value;save();extraView(id)}}
  let open=false;v.querySelector("#xOpen").onclick=e=>{open=!open;v.querySelectorAll("details").forEach(d=>d.open=open);e.target.textContent=open?"Close all":"Open all"};
  v.querySelector("#xBack").onclick=()=>location.hash="today";
  if(!x.pick)v.querySelector("#xDone").onclick=()=>{const ds=xDays(id);if(!ds.includes(today()))ds.push(today());S.xr[id]=ds.slice(-400);touch();save();const y=scrollY;extraView(id);scrollTo(0,y)};
  v.querySelectorAll("details.card").forEach(d=>d.addEventListener("toggle",()=>{if(d.open&&!S.read[rk(d.id)]){S.read[rk(d.id)]=1;save();const dt=d.querySelector("summary .dot");if(dt)dt.className="dot g"}}));
  v.querySelectorAll(".rcq").forEach(q=>q.onclick=()=>q.classList.toggle("open"));
  scrollTo(0,0);
}
