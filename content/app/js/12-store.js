/* ---------- Storage (v3.0): permanent ids, settings, migration, backups ----------
   PERMANENT ID RULE: every question and flashcard carries a permanent "id" (ids.py writes it into the day file).
   In memory the app keys progress by position ("1|prac|4", "q|1|prac|4", "f|1|0"), as the screens expect; on disk
   (localStorage "ca-app-v1", format v:3) every such key is stored by id. When a day's questions are added, removed
   or reordered, each answer still lands on its own question. An id that is no longer in the content (a question
   withdrawn) is kept aside in _orph and restored if the question comes back, so nothing is ever thrown away. */
const KEY="ca-app-v1",BK="ca-bk",FMT=3;
const CFG0={exam:"2027-09-01",exam2:"2028-01-02",grp:1,neg:0,cap:80,newCap:15,diag:1};
const IDX={q:{},qi:{},f:{},fi:{}};
KEYS.forEach(day=>{const d=DAYS[day];(d.flash||[]).forEach((f,i)=>{if(f.id){IDX.f[day+"|"+i]=f.id;IDX.fi[f.id]=day+"|"+i}});
  Object.entries(d.sets||{}).forEach(([k,s])=>(s.q||[]).forEach((q,i)=>{if(q.id){const p=day+"|"+k+"|"+i;IDX.q[p]=q.id;IDX.qi[q.id]=p}}))});
const qid=(day,k,i)=>IDX.q[day+"|"+k+"|"+i];
/* key maps: position key <-> stored key; unknown keys go to / come from the orphan bag */
function mapKeys(o,fn,orph,tag){const r={};Object.entries(o||{}).forEach(([k,v])=>{const n=fn(k);if(n)r[n]=v;else if(orph)(orph[tag]=orph[tag]||{})[k]=v});return r}
const posQ=k=>IDX.q[k],idQ=k=>IDX.qi[k];
const posS=k=>{const p=k.split("|");if(p[0]==="f"){const id=IDX.f[p[1]+"|"+p[2]];return id?"f:"+id:null}if(p[0]==="q"){const id=IDX.q[p.slice(1).join("|")];return id?"q:"+id:null}return null};
const idS=k=>{const m=/^([fq]):(.*)$/.exec(k);if(!m)return null;const p=m[1]==="f"?IDX.fi[m[2]]:IDX.qi[m[2]];return p?m[1]+"|"+p:null};
function toDisk(S){const o=JSON.parse(JSON.stringify(S)),orph=o._orph||{};
  o.qr=mapKeys(S.qr,posQ,orph,"qr");o.srs=mapKeys(S.srs,posS,orph,"srs");
  if(o.rp){o.rp.seen=mapKeys(S.rp.seen,posQ,orph,"seen");(o.rp.papers||[]).forEach(p=>{if(p.k)p.k=p.k.map(([d,k,i,b])=>[d,qid(d,k,i)||(d+"|"+k+"|"+i),b])})}
  (o.ct||[]).forEach(p=>{if(p.k)p.k=p.k.map(([d,k,i,b])=>[d,qid(d,k,i)||(d+"|"+k+"|"+i),b])});
  /* orphans that are known again move back; the rest stay in the bag */
  Object.entries(orph).forEach(([tag,bag])=>{Object.keys(bag).forEach(k=>{const back=tag==="srs"?idS(k):idQ(k);if(back){const t=tag==="seen"?(o.rp.seen):o[tag];if(t&&!(k in t))t[k]=bag[k];delete bag[k]}})});
  o._orph=orph;o.v=FMT;return o}
function fromDisk(o){if(!o||o.v!==FMT)return o;const orph=o._orph||{};
  o.qr=mapKeys(o.qr,idQ,orph,"qr");o.srs=mapKeys(o.srs,idS,orph,"srs");
  if(o.rp){o.rp.seen=mapKeys(o.rp.seen,idQ,orph,"seen");(o.rp.papers||[]).forEach(p=>{if(p.k)p.k=p.k.map(([d,id,b])=>{const x=IDX.qi[id];return x?[...x.split("|").map((v,j)=>j===2?+v:v),b]:[d,"?",-1,b]})})}
  (o.ct||[]).forEach(p=>{if(p.k)p.k=p.k.map(([d,id,b])=>{const x=IDX.qi[id];return x?[...x.split("|").map((v,j)=>j===2?+v:v),b]:[d,"?",-1,b]})});
  o._orph=orph;return o}
/* MIGRATION: v2.x stored positions directly (no "v"); they are read as they are and written as v3 on the next save */
function migrate(o){if(!o||typeof o!=="object")return {};
  ["eng","quant","cq"].forEach(k=>{Object.keys(o.qr||{}).forEach(x=>{if(x.split("|")[1]===k)delete o.qr[x]})});
  delete o.gf;delete o.gfv;delete o._noNew;return o}
let S={flash:{},map:[],hist:[],day:KEYS[KEYS.length-1],fs:18,srs:{},st:{},read:{},last:null,act:[],hide:false};
let LOADERR="";
/* SAFE MIGRATION: the v2 progress is kept untouched in "ca-app-v2-raw" before the first v3 save, and progress that
   cannot be read is kept in "ca-app-unread" instead of being overwritten (Settings > Restore from text can bring either back) */
try{const raw=localStorage.getItem(KEY);if(raw){try{if(!/"v":3\b/.test(raw)&&!localStorage.getItem("ca-app-v2-raw"))localStorage.setItem("ca-app-v2-raw",raw)}catch(x){}
  try{S=Object.assign(S,migrate(fromDisk(JSON.parse(raw))))}catch(e){LOADERR=String(e);try{localStorage.setItem("ca-app-unread",raw)}catch(x){}}}}catch(e){LOADERR=String(e)}
["srs","st","read","qr","qa","cfg"].forEach(k=>{if(!S[k]||typeof S[k]!=="object"||Array.isArray(S[k]))S[k]={}});
["act","map","hist","ct"].forEach(k=>{if(!Array.isArray(S[k]))S[k]=[]});
S.cfg=Object.assign({},CFG0,S.cfg);
if(!DAYS[S.day])S.day=KEYS[KEYS.length-1];
S.rp=S.rp||{};S.rp.papers=S.rp.papers||[];S.rp.lv=S.rp.lv||{};S.rp.seen=S.rp.seen||{};
/* EXAM is the date the countdown, the spaced review and the final sweep aim at: Settings > Exam dates */
let EXAM=S.cfg.grp===2?S.cfg.exam2:S.cfg.exam;
const examName=()=>S.cfg.grp===2?"CA Inter Group II":"CA Inter Group I";
const save=()=>{S._mt=Date.now();try{localStorage.setItem(KEY,JSON.stringify(toDisk(S)))}catch(e){try{window.saveErr&&saveErr(e)}catch(x){}}
  clearTimeout(window.__tgS);window.__tgS=setTimeout(()=>{try{tgPush()}catch(e){}},3000)};
/* BACKUP RULE (v3.0): once a day, on the first start, the app keeps a snapshot of the progress; the last 7 stay on the
   phone (Settings > Backup lists them and can restore any). "Save a backup file" writes the full progress to the phone's
   Downloads folder; "Restore from a file" or "Restore from text" brings it back on this or another phone. */
function bkList(){try{const a=JSON.parse(localStorage.getItem(BK)||"[]");return Array.isArray(a)?a:[]}catch(e){return []}}
function bkSnap(force){const t=today(),a=bkList();if(!force&&a.length&&a[a.length-1].d===t)return;
  if(!Object.keys(S.qr).length&&!Object.keys(S.srs).length&&!Object.keys(S.read).length)return;
  a.push({d:t,at:Date.now(),s:JSON.stringify(toDisk(S))});while(a.length>7)a.shift();
  try{localStorage.setItem(BK,JSON.stringify(a))}catch(e){a.splice(0,a.length-3);try{localStorage.setItem(BK,JSON.stringify(a))}catch(x){}}}
function bkText(){return JSON.stringify({app:"ca-inter-daily",ver:"/*VERSION*/",at:new Date().toISOString(),S:toDisk(S),use:(()=>{try{return JSON.parse(localStorage.getItem("ca-use-v1")||"null")}catch(e){return null}})()})}
function bkRestore(txt){let o=JSON.parse(String(txt).trim());if(o&&o.app==="ca-inter-daily"){if(o.use)try{localStorage.setItem("ca-use-v1",JSON.stringify(o.use))}catch(e){}o=o.S}
  if(!o||typeof o!=="object"||!("srs" in o))throw new Error("not a CA Inter Daily backup");
  bkSnap(true);localStorage.setItem(KEY,JSON.stringify(o));location.reload()}
setTimeout(()=>{try{bkSnap()}catch(e){}},4000);
