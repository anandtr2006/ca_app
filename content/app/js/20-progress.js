/* Card dots on the Notes tab (traffic light) and per-question results.
   S.st[day|card] = {ok, bad, l}: answers on that card; S.qr[day|set|i] = 1 right / 0 wrong (latest answer). */
function mark(day,id,ok){const k=day+"|"+id;const s=S.st[k]||{ok:0,bad:0,l:1};if(ok)s.ok++;else s.bad++;s.l=ok?1:0;S.st[k]=s}
function qmark(day,k,i,ok){if(k===undefined||i===undefined)return;S.qr[day+"|"+k+"|"+i]=ok?1:0}
/* "ret" is the retention bank: used only by retention papers and custom tests, never shown as a set */
const HIDE=k=>k==="ret";
function cardQs(day,id){const d=DAYS[day];if(!d)return [];const o=[];Object.entries(d.sets).forEach(([k,s])=>{if(HIDE(k)||k==="apply")return;s.q.forEach((q,i)=>{if(q.r===id)o.push(day+"|"+k+"|"+i)})});return o}
function level(day,id){const qs=cardQs(day,id);if(!qs.length&&S.read&&S.read[day+"|"+id]&&!S.st[day+"|"+id])return "g";
  if(qs.length){const v=qs.map(k=>S.qr[k]);if(v.every(x=>x===1))return "g";if(v.some(x=>x===0))return "r";if(v.some(x=>x===1))return "a";}
  const s=S.st[day+"|"+id];if(!s)return "";if(qs.length)return s.l?"a":"r";if(!s.l||s.bad>s.ok)return "r";if(s.ok>=3&&s.ok>=s.bad*3)return "g";return "a"}
