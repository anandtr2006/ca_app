function route(){
  const xm=/^x-(.+)$/.exec((location.hash||"").slice(1));
  if(xm&&EXTRAS.some(x=>x.id===xm[1])){document.querySelectorAll("section.view").forEach(s=>s.classList.toggle("on",s.id==="v-extra"));document.querySelectorAll("nav.tabs a").forEach(a=>a.classList.remove("on"));extraView(xm[1]);pill();return}
  const h=(location.hash||"#today").slice(1),v=["today","notes","review","test","map","target",...Object.keys(VIEWS)].includes(h)?h:"today";
  document.querySelectorAll("section.view").forEach(s=>s.classList.toggle("on",s.id==="v-"+v));
  document.querySelectorAll("nav.tabs a").forEach(a=>a.classList.toggle("on",a.dataset.v===v||(a.dataset.alt||"").split(" ").includes(v)));
  if(VIEWS[v]){try{VIEWS[v]()}catch(e){document.getElementById("v-"+v).innerHTML=`<p class="note">This screen failed: ${String(e)}</p>`}}
  if(v==="today")todayView();if(v==="target")targetView();tgPush();if(v==="review")reviewView();if(v==="map")map();if(v==="test"){if(cur){renderTest();if(cur.y!=null){const y=cur.y;cur.y=null;setTimeout(()=>scrollTo(0,y),0)}else goFirstOpen()}else testHome()}
  if(v==="notes"){document.querySelectorAll("#v-notes details.card>summary .dot").forEach(d=>{d.className="dot "+level(S.day,d.closest("details").id)});document.querySelectorAll("#v-notes details.card[open]").forEach(d=>{if(level(S.day,d.id)==="g")d.open=false});updProg();updChaps();if(skipJump)skipJump=false;else goPending()}
  pill();
}
document.addEventListener("click",e=>{const b=e.target.closest("[data-go]");if(!b)return;const[d,id]=b.dataset.go.split("|");if(cur&&location.hash==="#test")cur.y=scrollY;openCard(d,id)});
setFs();head();notes();window.addEventListener("hashchange",route);route();
/* 1.16.5 BACK STEP RULE (Anand, 17-11-2026: "each back option by swiping to the right [should] take me to the previous page"):
   the app keeps its own back stack. Every tap that changes the screen (tab, day, a "Read ›" card link, a test or paper
   started, the next paper question, a search result, an Extra) saves the screen it left: hash, day, test, paper question,
   scroll position and which notes cards were open. Android's back (MainActivity.onBackPressed) calls appBack():
   1) close what is open on top (picture viewer, picker sheet, search, menu drawer, star menu); 2) else go to the saved
   screen exactly as it was; 3) else go Home; 4) at Home with nothing saved it returns false and Android asks
   "Swipe back again to exit". Never route back through WebView history (it re-ran route() and reset the page). */
const NAV=[];let navPre=null,navBusy=false,navN=0,navY=0;
const navId=o=>o?(o._nid||(o._nid=++navN)):0;
const navKey=()=>[(location.hash||"#today"),S.day,navId(cur),cur&&cur.paper&&!cur.done?cur.pi:"",navId(rv)].join("|");
const navOpenable=h=>h==="#notes"||/^#x-/.test(h);
function navSnap(){const h=location.hash||"#today",v=document.querySelector("section.view.on");
  return {h,day:S.day,cur,rv,pi:cur&&cur.paper?cur.pi:null,y:scrollY,key:navKey(),
    open:v&&navOpenable(h)?[...v.querySelectorAll("details")].map((d,i)=>d.open?i:-1).filter(i=>i>=0):null,
    lv:h==="#notes"&&v?Object.fromEntries([...v.querySelectorAll("details.card[open]")].map(d=>[d.id,level(S.day,d.id)])):null,t:Date.now()}}
function navPush(s){if(!s||s.pushed)return;s.pushed=true;const top=NAV[NAV.length-1];if(top&&top.key===s.key){top.y=s.y;top.open=s.open;top.sr=s.sr;return}NAV.push(s);if(NAV.length>300)NAV.shift()}
document.addEventListener("click",e=>{if(navBusy)return;const s=navSnap();s.force=!!e.target.closest("[data-go]");navPre=s;
  setTimeout(()=>{if(navPre===s&&(s.force||navKey()!==s.key))navPush(s)},40)},true);
addEventListener("scroll",()=>{if(!navBusy)navY=scrollY},{passive:true});
addEventListener("hashchange",e=>{if(navBusy)return;
  if(navPre&&!navPre.pushed&&Date.now()-navPre.t<1500&&navPre.key!==navKey()){navPush(navPre);return}
  if(!navPre||navPre.pushed||Date.now()-navPre.t>=1500){const h="#"+((e.oldURL||"").split("#")[1]||"today");navPush({h,day:S.day,cur,rv,pi:cur&&cur.paper?cur.pi:null,y:navY,key:h+"|"+S.day,open:null})}});
function navRestore(s){navBusy=true;
  if(String(S.day)!==String(s.day)&&DAYS[s.day]){S.day=s.day;save();head();notes()}
  cur=s.cur;rv=s.rv;if(cur&&cur.paper&&s.pi!=null)cur.pi=s.pi;
  if(s.h==="#notes")skipJump=true;else skipJump=false;
  if(s.h==="#test"&&cur&&!cur.paper)cur.y=s.y;
  history.replaceState(history.state,"",s.h);
  try{dispatchEvent(new HashChangeEvent("hashchange"))}catch(e){route()}
  if(s.sr)srReopen(s.sr);
  if(s.h==="#test"&&cur&&cur.paper&&s.pi!=null&&cur.pi!==s.pi){cur.pi=s.pi;renderTest()}
  const v=document.querySelector("section.view.on");
  if(v&&s.open){const ds=[...v.querySelectorAll("details")];ds.forEach((d,i)=>{const o=s.open.includes(i);if(d.open!==o)d.open=o})}
  /* 1.16.8 DONE-FOLD BACK RULE (Anand, 17-11-2026: "if all the portions of that section are done - fold it and show as
     Next the next section to be studied"): back to Notes after a practice (or any trip away) folds every card that was
     open and not green when he left and is green now, then goPending() marks and scrolls to the next pending card
     below it (else the first pending card of the day) and folds a chapter whose cards are all green. Cards already green when he left are restored as they were. */
  let fin=null;
  if(s.h==="#notes"&&s.lv&&v)Object.entries(s.lv).forEach(([id,l])=>{const d=document.getElementById(id);if(d&&d.open&&l!=="g"&&level(S.day,id)==="g"){d.open=false;fin=fin||d}});
  if(fin){updProg();updChaps();requestAnimationFrame(()=>{if(firstPending())goPending(false,fin);else{fin.scrollIntoView({block:"start"});scrollBy(0,-12)}
    setTimeout(()=>{navY=scrollY;navBusy=false},120)});return}
  const go=()=>{if(s.h==="#test"&&cur&&cur.paper&&!cur.done)pTop();else scrollTo(0,s.y)};
  requestAnimationFrame(()=>{go();setTimeout(()=>{go();navY=scrollY;navBusy=false},90)})}
function appBack(){const H=document.documentElement;
  if(navBusy)return true;
  if(document.getElementById("zoom").classList.contains("on")||H.classList.contains("pk-open")){if(history.state&&(history.state.z||history.state.pk))history.back();else{document.getElementById("zx").click()}return true}
  if(!document.getElementById("srch").hidden){srClose();return true}
  const dr=document.getElementById("drw");if(!dr.hidden&&dr.classList.contains("on")){closeDrw();return true}
  if(H.classList.contains("nav-open")){H.classList.remove("nav-open");document.getElementById("navFab").setAttribute("aria-expanded","false");return true}
  const k=navKey();while(NAV.length&&NAV[NAV.length-1].key===k)NAV.pop();
  if(NAV.length){navRestore(NAV.pop());return true}
  if((location.hash||"#today")!=="#today"){navRestore({h:"#today",day:S.day,cur,rv,pi:cur&&cur.paper?cur.pi:null,y:0,open:null});return true}
  return false}
window.appBack=appBack;
