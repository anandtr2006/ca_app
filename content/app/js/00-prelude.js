/* NO EMPTY REASON RULE (1.21.6, 22-11-2026): a missing or placeholder reason prints nothing after the key, never a stray ". " or "·" */
function xr(x){x=String(x||"").trim();return x&&x!=="·"?". "+x:"";}
/* SINGLE LABEL RULE (1.21.2): a match list whose items already start with their own labels in order (A, B, C… / 1, 2, 3…) is shown without them, because the list draws its own labels */
function mStrip(a,num){a=a||[];const L=num?"123456789":"ABCDEFGHI",re=num?/^\s*\(?([1-9])[\).:]?\s+/:/^\s*\(?([A-Ia-i])[\).:]?\s+/;return a.length&&a.every((x,i)=>{const m=String(x).match(re);return m&&m[1].toUpperCase()===L[i]})?a.map(x=>String(x).replace(re,"")):a}
if(window.__swap===1)throw "page swap";
{
