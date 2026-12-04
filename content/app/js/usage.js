/* 1.30.4 USAGE TIMER RULE (Anand, 01-12-2026): "a timer which records the time I have spent on the app … once I have opened
   the app, it starts the timer, and when I have crossed 15 minutes continuously on the app, it should show me a notification
   then and there overlaid on the screen … I'll click somewhere and the notification should go … once for every 15 minutes …
   cumulative: 30 minutes, 1 hour … for the entire day keep a track … a record of daily timings."
   - Counts only while the app is on screen (page visible); a 1-second tick adds the real time since the last tick, and a gap
     over 5 s (timers frozen) adds nothing, and the time the app spends off screen never counts (U.ses.off).
   - A sitting = continuous time on screen. A break of up to 2 minutes (a quick look at another app) keeps the same sitting;
     after a longer break the next tick starts a new sitting.
   - Every 15 minutes of a sitting (15, 30, 45 minutes, 1 hour, 1 hour 15 minutes …) the overlay #useOv shows over whatever
     screen is open; a tap anywhere closes it (the tap does nothing else). Back also closes it.
   - Store: localStorage "ca-use-v1" (kept apart from "ca-app-v1"): d[yyyy-mm-dd] = {s: seconds, n: sittings started,
     l: longest sitting in seconds}, ses = current sitting. Written every 10 s and when the app goes off screen.
   - Shown live on the Today tab (#usePan), in the menu (#useT) and in the sheet #useP (today, this sitting, last 7 days,
     daily record from the first day counted, newest first). */
(function(){
const UK="ca-use-v1",STEP=900,GAP=5000,AWAY=120000;
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`,today=()=>iso(new Date());
const addDays=(x,n)=>{const d=new Date(x+"T00:00:00");d.setDate(d.getDate()+n);return iso(d)},dmy=x=>x.split("-").reverse().join("-");
let U={d:{},ses:null};try{const r=JSON.parse(localStorage.getItem(UK));if(r&&r.d&&typeof r.d==="object")U={d:r.d,ses:r.ses||null}}catch(e){}
let lastPut=0;
const put=()=>{try{localStorage.setItem(UK,JSON.stringify(U));lastPut=Date.now()}catch(e){}};
const hm=x=>{const m=Math.floor(x/60),h=Math.floor(m/60),r=m%60;return h?`${h} h ${String(r).padStart(2,"0")} min`:`${m} min`};
const words=m=>{const h=Math.floor(m/60),r=m%60;return [h?`${h} hour${h>1?"s":""}`:"",r?`${r} minutes`:""].filter(Boolean).join(" ")};
const hhmm=ms=>{const d=new Date(ms);return String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")};
const WD=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const day=k=>U.d[k]||(U.d[k]={s:0,n:0,l:0});
const oth=k=>{let t=0;try{Object.values(window.useOthers||{}).forEach(o=>{const x=o&&o.d&&o.d[k];if(x&&x.s)t+=+x.s})}catch(e){}return t};
const WEBU=!window.Android;let lastIn=Date.now();["mousemove","keydown","wheel","pointerdown","touchstart","scroll"].forEach(t=>addEventListener(t,()=>{lastIn=Date.now()},{passive:true,capture:true}));
/* website only: no mouse, key or scroll for 10 minutes = away from the desk; the clock stops until the next input */
const idle=()=>WEBU&&Date.now()-lastIn>600000;
const ov=document.getElementById("useOv"),P=document.getElementById("useP");
let away=false;/* 1.30.6: set by the native shell (onPause/onResume) */
function tick(){if(document.hidden||away)return;if(idle()){if(U.ses&&!U.ses.off){U.ses.last=Date.now();U.ses.off=1;put()}return}const now=Date.now();
  if(!U.ses||!(now-U.ses.last<=AWAY)||now<U.ses.last){U.ses={st:now,last:now,s:0,k:0};day(iso(new Date(now))).n++;put()}
  const g=now-U.ses.last,off=U.ses.off;U.ses.last=now;delete U.ses.off;
  if(!off&&g>0&&g<=GAP){const D=day(iso(new Date(now))),x=g/1000;D.s=Math.round((D.s+x)*10)/10;U.ses.s=Math.round((U.ses.s+x)*10)/10;if(U.ses.s>D.l)D.l=U.ses.s}
  if(U.ses.s>=(U.ses.k+1)*STEP){U.ses.k=Math.floor(U.ses.s/STEP);put();notice(U.ses.k*15)}
  if(now-lastPut>10000)put();
  paint()}
function notice(m){ov.querySelector(".uo-b").textContent=words(m);
  ov.querySelector(".uo-t").textContent=`You have crossed ${words(m)} on the app.`;
  ov.querySelector(".uo-s").textContent=`This sitting ${hm(U.ses.s)} · today ${hm(day(today()).s+oth(today()))}`;
  ov.hidden=false;requestAnimationFrame(()=>ov.classList.add("on"))}
function ovClose(){if(ov.hidden)return false;ov.classList.remove("on");ov.hidden=true;return true}
/* a tap anywhere while the notice shows only closes it: window capture runs before every document listener */
["click","pointerup","touchend"].forEach(t=>addEventListener(t,e=>{if(ov.hidden)return;e.stopImmediatePropagation();if(e.cancelable)e.preventDefault();if(t==="click"||t==="touchend")ovClose()},true));
["pointerdown","touchstart","mousedown"].forEach(t=>addEventListener(t,e=>{if(!ov.hidden)e.stopImmediatePropagation()},true));
function paint(){const D=day(today()),ss=U.ses?U.ses.s:0;
  document.querySelectorAll('[data-u="day"]').forEach(e=>e.textContent=hm(D.s+oth(today())));
  document.querySelectorAll('[data-u="ses"]').forEach(e=>e.textContent=hm(ss));
  document.querySelectorAll('[data-u="since"]').forEach(e=>e.textContent=U.ses?hhmm(U.ses.st):"–");
  document.querySelectorAll('[data-u="n"]').forEach(e=>e.textContent=D.n+(D.n===1?" sitting":" sittings"));
  document.querySelectorAll('[data-u="l"]').forEach(e=>e.textContent=hm(D.l));
  document.querySelectorAll('[data-u="next"]').forEach(e=>e.textContent=U.ses?hm((U.ses.k+1)*STEP-U.ses.s+59):"15 min")}
function sheet(){const t=today(),keys=Object.keys(U.d).sort();const first=keys[0]||t;const rows=[];
  for(let k=t;k>=first;k=addDays(k,-1)){rows.push(k);if(rows.length>400)break}
  const wk=[];for(let i=0;i<7;i++)wk.push(addDays(t,-i));
  const wTot=wk.reduce((a,k)=>a+(U.d[k]?U.d[k].s:0)+oth(k),0),wDays=wk.filter(k=>k>=first).length||1;
  const mx=Math.max(60,...rows.map(k=>(U.d[k]?U.d[k].s:0)+oth(k)));
  const row=k=>{const D0=U.d[k]||{s:0,n:0,l:0},D=Object.assign({},D0,{s:D0.s+oth(k)}),w=WD[new Date(k+"T00:00:00").getDay()],now=k===t;
    return `<div class="urow ${now?"now":""}"><span class="ud">${now?"Today":w}<small>${dmy(k)}</small></span><span class="ub"><i style="width:${Math.min(100,D.s/mx*100)}%"></i></span><span class="uv"${now?' data-u="day"':""}>${D.s?hm(D.s):"—"}</span>${D.n?`<span class="un">${D.n} sitting${D.n>1?"s":""} · longest ${hm(D.l)}</span>`:""}</div>`};
  document.getElementById("useB").innerHTML=`<div class="hero" style="margin-top:14px"><div class="big" data-u="day">0 min</div><h2 style="font-size:1.1em">on the app today</h2><p>${WD[new Date(t+"T00:00:00").getDay()]} ${dmy(t)} · <span data-u="n"></span></p></div>
  <div class="panel"><h3>This sitting</h3><div class="usum" style="margin-top:10px"><div><b data-u="ses">0 min</b><span>so far</span></div><div><b data-u="since">–</b><span>started at</span></div><div><b data-u="next">15 min</b><span>to the next notice</span></div></div></div>
  <div class="panel"><h3>Last 7 days</h3><div class="usum" style="margin-top:10px"><div><b>${hm(wTot)}</b><span>in all</span></div><div><b>${hm(wTot/wDays)}</b><span>a day on average</span></div><div><b data-u="l">0 min</b><span>longest sitting today</span></div></div></div>
  <div class="panel"><h3>Daily record</h3>${rows.map(row).join("")}</div>
  <p class="sub" style="margin:4px 2px">The clock runs only while the app is on screen. A break of up to 2 minutes keeps the same sitting; after a longer break a new sitting starts. A notice shows after every 15 minutes of a sitting.</p>`;
  paint()}
let sheetT=0;
function open(){const dr=document.getElementById("drw");if(dr&&!dr.hidden&&dr.classList.contains("on"))document.getElementById("drwX").click();sheet();P.hidden=false;P.scrollTop=0;clearInterval(sheetT);sheetT=setInterval(()=>{if(!P.hidden&&today()!==P.dataset.d){P.dataset.d=today();sheet()}},30000);P.dataset.d=today()}
function close(){if(P.hidden)return false;P.hidden=true;clearInterval(sheetT);return true}
document.getElementById("useX").addEventListener("click",close);
document.getElementById("useT").addEventListener("click",open);
document.addEventListener("click",e=>{if(e.target.closest("#usePan"))open()});
const ob=window.appBack;window.appBack=function(){if(ovClose()||close())return true;return ob?ob():false};
window.appFg=on=>{if(!on){away=true;if(U.ses){U.ses.last=Date.now();U.ses.off=1}put()}else{away=false;tick()}};
document.addEventListener("visibilitychange",()=>{if(document.hidden){if(U.ses){U.ses.last=Date.now();U.ses.off=1}put()}else if(!away)tick()});
addEventListener("pagehide",()=>{if(U.ses&&document.hidden){U.ses.last=Date.now();U.ses.off=1}put()});
window.useDays=()=>U.d;window.usePaint=()=>{paint();if(!P.hidden)sheet()};
window.useNow=()=>({today:day(today()).s,ses:U.ses?U.ses.s:0,k:U.ses?U.ses.k:0});
setInterval(tick,1000);tick();
})();
