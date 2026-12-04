/* ---------- Spaced review (v3.0: adaptive) ----------
   Each card or question in review has its own ease e (start 2.3, between 1.3 and 3.0) and gap iv in days.
   Knew it: the gap grows (1, then 3, then gap × ease) and the ease rises by 0.15, so a well-known card comes back less
   and less often. Unsure: back tomorrow, ease −0.15. Forgot: again this session, ease −0.3, gap starts over.
   EXAM COUNTDOWN (Cepeda et al., Psychological Science 19 (2008) 1095–1102: the best gap is about a fifth of the time
   left to the test): no gap is longer than a quarter of the days left to the card's final sweep day. Final sweep: every
   card comes once more in the three days before the exam date set in Settings (spread by card, so there is no pile);
   a card known in the sweep is done until the exam. rebal() runs once a day and pulls in a due date that is now too far.
   DAILY CAP: when more is due than Settings > "Most reviews in a day", dueToday() puts the weakest concepts and the most
   overdue cards first and leaves the rest for the next day. */
function examCap(d){const lim=addDays(EXAM,-2),t1=addDays(today(),1);return d>=EXAM?(lim>today()?lim:t1):d}
const SWEEP0=addDays(EXAM,-3);
const backOn=d=>d>=EXAM?"done till the exam":"comes back on "+dmy(d);
const hsh=k=>{let h=0;for(const ch of k)h=(h*31+ch.charCodeAt(0))>>>0;return h};
const sweepDay=k=>addDays(SWEEP0,hsh(k)%3);
const dGap=(a,b)=>Math.round((new Date(b+"T00:00:00")-new Date(a+"T00:00:00"))/864e5);
const E0=2.3,EMIN=1.3,EMAX=3;
function knewGap(it){const iv=it&&it.iv||0,e=it&&it.e||E0;return iv<1?1:iv<3?3:Math.round(iv*e)}
function capGap(key,g,known){const t=today(),sw=sweepDay(key);const D=dGap(t,sw);let c=Math.max(1,Math.round(D/4));if(known>=3)c=Math.max(2,c);return Math.max(1,Math.min(g,c))}
/* due date after "Knew it" (also shown on the button before he taps it) */
function nextDue(key){const t=today(),sw=sweepDay(key);if(t>=SWEEP0)return EXAM;const it=S.srs[key]||{};const g=capGap(key,knewGap(it),(it.b||0)+1);const d=addDays(t,g);return d>sw?sw:d}
function rebal(){const t=today();if(S.rbd===t)return;if(t<SWEEP0)Object.entries(S.srs||{}).forEach(([k,it])=>{if(!it||!it.due||it.due<=t)return;
  const sw=sweepDay(k),cap=capGap(k,Math.max(1,it.iv||INT[Math.max(1,it.b||1)]),it.b||0);
  if(it.due>addDays(t,cap))it.due=addDays(t,1+hsh(k)%cap);if(it.due>sw)it.due=sw});S.rbd=t;save()}
function schedule(key,res){const it=S.srs[key]||{b:0};it.e=it.e||E0;
  if(res==="f"){it.b=1;it.iv=0;it.e=Math.max(EMIN,it.e-.3);it.due=today()}
  else if(res==="u"){it.b=Math.max(1,it.b);it.iv=1;it.e=Math.max(EMIN,it.e-.15);it.due=addDays(today(),1)}
  else{const d=nextDue(key);it.iv=Math.max(1,dGap(today(),d));it.b=Math.min(5,it.b+1);it.e=Math.min(EMAX,it.e+.15);it.due=d}
  S.srs[key]=it}
function itemOf(key){const p=key.split("|");const d=DAYS[p[1]];if(!d)return null;if(p[0]==="f"){const f=d.flash[+p[2]];return f?{type:"f",day:p[1],i:+p[2],f}:null}const s=d.sets[p[2]];const q=s&&s.q[+p[3]];return q?{type:"q",day:p[1],set:p[2],i:+p[3],q}:null}
function dueKeys(){try{rebal()}catch(e){}const t=today();return Object.entries(S.srs).filter(([k,v])=>v.due<=t&&itemOf(k)).map(([k])=>k)}
/* today's review, weakest concepts and most overdue first, at most Settings > "Most reviews in a day" */
function dueToday(){const t=today(),k=dueKeys();const sc=key=>{const it=itemOf(key),c=it&&(it.type==="f"?it.f.r:it.q.r),m=c?mastery(it.day,c).lv:2;return m*10-Math.min(9,dGap(S.srs[key].due,t))};
  return k.map(x=>[x,sc(x)]).sort((a,b)=>a[1]-b[1]).slice(0,S.cfg.cap).map(x=>x[0])}
const newCount=day=>DAYS[day].flash.filter((f,i)=>!S.srs[`f|${day}|${i}`]).length;
