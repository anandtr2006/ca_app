/* ---------- Concept mastery (v3.0) ----------
   Every answer is logged against the question's permanent id in S.qa[id] = [[day, ok, guess, why, mode], …] (last 12):
   day = days since 1970, ok = 1 right / 0 wrong / 0.5 partly, guess = 1 when he marked it a guess, why = reason code
   for a wrong answer (WHY below), mode = "p" practice, "r" spaced review, "t" timed paper or test, "a" apply exercise,
   "f" flashcard. A concept is one notes card. Its level comes from all the evidence on that card's questions,
   flashcards and exercises, weighted towards recent answers, so one right answer does not make it "exam ready" and
   one careless slip does not wipe out earlier learning:
     0 Not studied  nothing read, nothing answered
     1 Exposed      read, or answered but under 60% (weighted)
     2 Understood   at least one right answer without a guess, 60% or more
     3 Can apply    right on two or more different items (or one exercise), 70% or more
     4 Retained     level 3, and right again 6 or more days after first meeting the card, 75% or more
     5 Exam ready   level 4, and right on an unfamiliar item (harder, curveball, retention, past paper) or under time
                    in the last 30 days, 80% or more
   A card not answered right for 45 days drops one level (never below 2): it is due for a check. */
const MLV=["Not studied","Exposed","Understood","Can apply","Retained","Exam ready"];
const MFIX=["Read the card","Revise the card, then answer its questions","Practise more of its questions","Come back after a week to check it stays","Try it under time and on harder questions","Keep it in review"];
const eday=(t)=>Math.floor((t?new Date(t+"T00:00:00"):new Date()).getTime()/864e5);
const UNF={hard:1,curve:1,ret:1,pyq:1};
function logAttempt(q,ok,g,mode){if(!q||!q.id)return;const a=S.qa[q.id]=S.qa[q.id]||[];a.push([eday(),ok===true?1:ok===false?0:+ok,g?1:0,0,mode||"p",q._k||""]);if(a.length>12)a.splice(0,a.length-12)}
function lastWrong(id){const a=S.qa[id];if(!a||!a.length)return null;const x=a[a.length-1];return x[1]<1?x:null}
/* items of a card: question sets, flashcards, apply exercises */
function cardItems(day,id){const d=DAYS[day];if(!d)return [];const o=[];
  Object.entries(d.sets||{}).forEach(([k,s])=>(s.q||[]).forEach(q=>{if(q.r===id&&q.id)o.push({id:q.id,k})}));
  (d.flash||[]).forEach(f=>{if(f.r===id&&f.id)o.push({id:f.id,k:"flash"})});return o}
function mastery(day,id){const items=cardItems(day,id),now=eday();let W=0,C=0,first=1e9,rightAfterGap=false,rightUnf=false,distinct=0,lastRight=0,any=false,applied=false;
  items.forEach(it=>{const a=S.qa[it.id];if(!a||!a.length)return;any=true;let itemRight=false;
    a.forEach(([d,ok,g,why,mode,k])=>{first=Math.min(first,d);const w=Math.pow(.5,(now-d)/21);
      const credit=ok>=1?(g?.3:1):ok>0?ok*.8:0,pen=(ok<1&&why==="c")?.5:1;W+=w*pen;C+=w*credit;
      if(ok>=1&&!g){itemRight=true;lastRight=Math.max(lastRight,d);if(UNF[k]||mode==="t")rightUnf=rightUnf||now-d<=30;if(mode==="a")applied=true}});
    if(itemRight)distinct++;
    a.forEach(([d,ok,g])=>{if(ok>=1&&!g&&d-first>=6)rightAfterGap=true})});
  const read=!!(S.read&&S.read[day+"|"+id]);
  if(!any)return {lv:read?1:0,acc:null,n:0};
  const acc=W?C/W:0;let lv=1;
  if(lastRight&&acc>=.6)lv=2;
  if(lv>=2&&(distinct>=2||applied)&&acc>=.7)lv=3;
  if(lv>=3&&rightAfterGap&&acc>=.75)lv=4;
  if(lv>=4&&rightUnf&&acc>=.8)lv=5;
  if(lv>2&&lastRight&&now-lastRight>45)lv--;
  return {lv,acc,n:items.length}}
const mchip=(day,id)=>{const m=mastery(day,id);return `<span class="mlv l${m.lv}" title="${MLV[m.lv]}">${MLV[m.lv]}</span>`};
/* every concept card of every day (dividers and summary cards left out) */
const META=/^(overview|§0|§1 |§2|coverage|what icai|§9|§12|map of)/i;
function concepts(filter){const o=[];KEYS.forEach(day=>{const d=DAYS[day];if(filter&&!filter(d,day))return;(d.notes||[]).forEach(n=>{if(n.div||!n.id||META.test(n.name||"")||META.test(n.badge||""))return;o.push({day,id:n.id,n})})});return o}
function masteryPct(list){if(!list.length)return 0;return Math.round(list.reduce((a,c)=>a+mastery(c.day,c.id).lv,0)/(list.length*5)*100)}
/* paper of a day: "P1"… from the title "Day N · P1 · …" */
const dayPaper=day=>{const m=/\bP([1-6])\b/.exec((DAYS[day]||{}).title||"");return m?"P"+m[1]:"P1"};
/* retention: answers on items first met 7 or more days earlier, in the last 30 days, that were right without a guess */
function retention(){let n=0,r=0;const now=eday();Object.values(S.qa).forEach(a=>{if(!a.length)return;const f=a[0][0];a.forEach(([d,ok,g])=>{if(now-d<=30&&d-f>=7){n++;if(ok>=1&&!g)r++}})});return n?Math.round(r/n*100):null}
