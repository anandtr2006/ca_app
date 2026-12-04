/* ---------- Why-wrong diagnosis (v3.0) ----------
   After a wrong answer (practice, papers, custom tests) the app asks why, if Settings > "Ask why after a wrong answer"
   is on. The reason is stored on that answer (S.qa[id], field why) and decides the fix the app suggests and applies:
     u  I did not understand the concept   -> relearn the card, then its simpler questions
     f  I understood it but forgot          -> the card's flashcards come back in tomorrow's review
     x  I confused two similar ideas        -> compare them side by side
     c  A careless mistake                  -> counts half against the concept's mastery
     t  I ran out of time                   -> practise the card's questions under time
     g  I had no idea and guessed           -> start from the card
   The Progress tab shows how the reasons split. */
const WHY=[["u","I did not understand the concept"],["f","I understood it but forgot"],["x","I confused two similar ideas"],["c","A careless mistake"],["t","I ran out of time"],["g","I had no idea and guessed"]];
const WHYFIX={u:"Relearn the concept: open the card below, read it again, then answer its card-check questions.",
  f:"Recall, not reading: the card's flashcards come back in tomorrow's review, then at growing gaps.",
  x:"Put the two ideas side by side: write down the one test that tells them apart, then retry the question.",
  c:"Slow down: read the last line of the question and every option before you tap. A slip counts only half against this concept.",
  t:"Speed: practise this card's questions in a timed custom test (Tests > Build a test).",
  g:"Start from the card: read it, then answer its questions without guessing."};
function diagHtml(q){if(!S.cfg.diag||!q||!q.id)return "";const w=lastWrong(q.id);if(!w)return "";const sel=w[3]||"";
  return `<div class="dg" data-dg="${q.id}"><b>Why did you get this wrong?</b><div class="dgo">${WHY.map(([k,t])=>`<button type="button" class="${sel===k?"on":""}" data-why="${k}">${t}</button>`).join("")}</div>${sel?`<p class="fix"><b>Fix:</b> ${WHYFIX[sel]}</p>`:""}</div>`}
function setWhy(id,k){const a=S.qa[id];if(!a||!a.length)return;const x=a[a.length-1];if(x[1]>=1)return;x[3]=k;
  if(k==="f"){const p=IDX.qi[id];if(p){const[day]=p.split("|"),q=itemQ(p);if(q&&q.r)(DAYS[day].flash||[]).forEach((f,i)=>{if(f.r===q.r){const key=`f|${day}|${i}`,it=S.srs[key]||{b:1};it.due=addDays(today(),1);S.srs[key]=it}})}}
  save()}
const itemQ=p=>{const[d,k,i]=p.split("|");return DAYS[d]&&DAYS[d].sets[k]&&DAYS[d].sets[k].q[+i]};
document.addEventListener("click",e=>{const b=e.target.closest("[data-why]");if(!b)return;const box=b.closest("[data-dg]");if(!box)return;
  setWhy(box.dataset.dg,b.dataset.why);const p=IDX.qi[box.dataset.dg],q=p&&itemQ(p);if(q){const t=document.createElement("div");t.innerHTML=diagHtml(q);box.replaceWith(t.firstElementChild)}});
/* share of each reason among the wrong answers that carry one */
function whySplit(){const c={};let n=0;Object.values(S.qa).forEach(a=>a.forEach(x=>{if(x[1]<1&&x[3]){c[x[3]]=(c[x[3]]||0)+1;n++}}));return {c,n}}
