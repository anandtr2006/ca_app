/* ---------- Settings view (#settings): exam dates, marking, review load, backup and restore ---------- */
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const NEGS=[[0,"No negative marking (ICAI MCQs)"],[0.25,"One-quarter negative"],[1/3,"One-third negative"]];
const negName=()=>((NEGS.find(n=>Math.abs(n[0]-S.cfg.neg)<1e-6)||NEGS[0])[1]);
function dlText(name,txt){try{if(window.Android&&Android.saveFile){const r=Android.saveFile(name,txt);return r||"Saved."}}catch(e){return "Could not save: "+e}
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([txt],{type:"application/json"}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);return "Downloaded "+name}
window.saveErr=e=>{const m=document.getElementById("stMsg");if(m)m.textContent="The phone refused to save progress ("+e+"). Save a backup file now."};
VIEWS.settings=function(){const v=document.getElementById("v-settings"),c=S.cfg,snaps=bkList().slice().reverse();
  v.innerHTML=`<div class="panel"><h3>Exam dates</h3><p class="sub">The countdown, the spaced review and the final sweep before the exam all follow the exam you are preparing for now.</p>
  <label class="st-r"><span>Group I exam</span><input type="date" id="stE1" value="${c.exam}"></label>
  <label class="st-r"><span>Group II exam</span><input type="date" id="stE2" value="${c.exam2}"></label>
  <div class="st-seg" role="radiogroup"><button type="button" data-grp="1" class="${c.grp!==2?"on":""}">Preparing for Group I</button><button type="button" data-grp="2" class="${c.grp===2?"on":""}">Preparing for Group II</button></div>
  <p class="sub">Final sweep: every card comes back once more between ${dmy(addDays(EXAM,-3))} and ${dmy(addDays(EXAM,-1))}.</p></div>
  <div class="panel"><h3>Marking in retention papers and custom tests</h3><select id="stNeg">${NEGS.map(([n,l])=>`<option value="${n}" ${Math.abs(n-c.neg)<1e-6?"selected":""}>${l}</option>`).join("")}</select>
  <p class="sub">ICAI's MCQ papers carry no negative marking. Pick a negative mark only to practise caution.</p></div>
  <div class="panel"><h3>Daily review load</h3><label class="st-r"><span>Most reviews in a day</span><input type="number" id="stCap" min="10" max="500" step="10" value="${c.cap}"></label>
  <label class="st-r"><span>New flashcards in a session</span><input type="number" id="stNew" min="5" max="50" step="5" value="${c.newCap}"></label>
  <label class="st-r"><span>Ask why after a wrong answer</span><input type="checkbox" id="stDiag" ${c.diag?"checked":""}></label>
  <p class="sub">When more cards fall due than the limit, the weakest come first and the rest wait for the next day.</p></div>
  <div class="row"><button class="pri" id="stSave">Save settings</button></div><p class="note" id="stMsg">${LOADERR?"The saved progress could not be read: "+esc(LOADERR)+". Restore a backup below.":""}</p>
  <div class="panel"><h3>Backup and restore</h3><p class="sub">The app keeps a snapshot each day (the last 7). Save a backup file now and then, so a new phone can take over your progress.</p>
  <div class="row"><button class="pri" id="bkFile">Save a backup file</button><button id="bkCopy2">Copy backup text</button></div>
  <div class="row"><label class="btnf">Restore from a file<input type="file" id="bkIn" accept=".json,application/json,text/plain" hidden></label><button id="bkPaste">Restore from text</button></div>
  <textarea id="bkTxt" hidden rows="4" placeholder="Paste the backup text here, then tap Restore from text again"></textarea>
  <h4>Snapshots on this phone</h4>${snaps.length?snaps.map((b,i)=>`<div class="st-bk"><span>${dmy(b.d)} · ${Math.round(b.s.length/1024)} KB</span><button type="button" data-bk="${snaps.length-1-i}">Restore</button></div>`).join(""):`<p class="sub">No snapshot yet: the first one is taken once you have studied something.</p>`}
  <p class="note" id="bkMsg"></p></div>`;
  let grp=c.grp;v.querySelectorAll("[data-grp]").forEach(b=>b.onclick=()=>{grp=+b.dataset.grp;v.querySelectorAll("[data-grp]").forEach(x=>x.classList.toggle("on",x===b))});
  v.querySelector("#stSave").onclick=()=>{const e1=v.querySelector("#stE1").value,e2=v.querySelector("#stE2").value,m=v.querySelector("#stMsg");
    if(!/^\d{4}-\d\d-\d\d$/.test(e1)||!/^\d{4}-\d\d-\d\d$/.test(e2)){m.textContent="Enter both exam dates.";return}
    Object.assign(S.cfg,{exam:e1,exam2:e2,grp,neg:+v.querySelector("#stNeg").value,cap:Math.max(10,+v.querySelector("#stCap").value||80),newCap:Math.max(5,+v.querySelector("#stNew").value||15),diag:v.querySelector("#stDiag").checked?1:0});
    S.rbd="";save();m.textContent="Saved. Restarting…";setTimeout(()=>location.reload(),400)};
  const msg=t=>{v.querySelector("#bkMsg").textContent=t};
  v.querySelector("#bkFile").onclick=()=>{bkSnap(true);msg(dlText(`ca-inter-backup-${today()}.json`,bkText()))};
  v.querySelector("#bkCopy2").onclick=()=>copyText(bkText(),v.querySelector("#bkMsg"));
  v.querySelector("#bkIn").onchange=e=>{const f=e.target.files&&e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{bkRestore(r.result)}catch(x){msg("That file is not a CA Inter Daily backup.")}};r.readAsText(f)};
  v.querySelector("#bkPaste").onclick=()=>{const t=v.querySelector("#bkTxt");if(t.hidden){t.hidden=false;t.focus();return}try{bkRestore(t.value)}catch(x){msg("That text is not a CA Inter Daily backup.")}};
  v.querySelectorAll("[data-bk]").forEach(b=>b.onclick=()=>{if(b.dataset.arm!=="1"){b.dataset.arm="1";b.textContent="Tap again to restore";return}
    const a=bkList()[+b.dataset.bk];if(a)try{bkRestore(a.s)}catch(x){msg("That snapshot could not be read.")}});
};
document.getElementById("setT").onclick=()=>{closeDrw();location.hash="#settings"};
document.getElementById("tgtT").onclick=()=>{closeDrw();location.hash="#target"};
